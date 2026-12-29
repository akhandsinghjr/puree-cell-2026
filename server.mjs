import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const DATA_PATH = process.env.DATA_PATH || path.join(__dirname, 'data', 'state.json');
const DIST_DIR = path.join(__dirname, 'dist');

// Optional free cloud persistence via Upstash Redis REST API (never wipes on Render free tier!)
const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';
const USE_UPSTASH = Boolean(UPSTASH_URL && UPSTASH_TOKEN);
const REDIS_HASH_KEY = process.env.UPSTASH_REDIS_KEY || 'puree_cell_2026:members';

app.use(express.json({ limit: '2mb' }));

/* ---------------------------- Upstash Helpers ----------------------------- */
async function upstashCommand(commandArgs) {
  const res = await fetch(UPSTASH_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commandArgs),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upstash error ${res.status}: ${text}`);
  }
  return res.json();
}

function getYear(req) {
  return String(req.query?.year) === '2027' ? 2027 : 2026;
}

function getRedisKeyForYear(year) {
  return year === 2027 ? 'puree_cell_2027:members' : REDIS_HASH_KEY;
}

function getDiskPathForYear(year) {
  if (year === 2027) {
    return path.join(path.dirname(DATA_PATH), 'state-2027.json');
  }
  return DATA_PATH;
}

async function readStateFromUpstash(year = 2026) {
  const { result } = await upstashCommand(['HGETALL', getRedisKeyForYear(year)]);
  if (!Array.isArray(result) || result.length === 0) {
    return null;
  }
  const members = {};
  let updatedAt = new Date().toISOString();
  for (let i = 0; i < result.length; i += 2) {
    const key = result[i];
    const val = result[i + 1];
    if (key === '__updatedAt') {
      updatedAt = val;
    } else {
      try {
        members[key] = JSON.parse(val);
      } catch {
        // ignore malformed entry
      }
    }
  }
  if (Object.keys(members).length === 0) return null;
  return { members, updatedAt };
}

async function writeMemberToUpstash(memberId, memberPayload, year = 2026) {
  const now = new Date().toISOString();
  const enriched = { ...memberPayload, lastUpdated: now };
  await upstashCommand([
    'HSET',
    getRedisKeyForYear(year),
    memberId,
    JSON.stringify(enriched),
    '__updatedAt',
    now,
  ]);
  return readStateFromUpstash(year);
}

async function writeFullStateToUpstash(state, year = 2026) {
  const now = new Date().toISOString();
  const args = ['HSET', getRedisKeyForYear(year), '__updatedAt', now];
  for (const [memberId, member] of Object.entries(state.members || {})) {
    args.push(memberId, JSON.stringify({ ...member, lastUpdated: member.lastUpdated || now }));
  }
  await upstashCommand(args);
  return readStateFromUpstash(year);
}

/* --------------------------- Local Disk Helpers --------------------------- */
async function ensureDataDir(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

async function readStateFromDisk(year = 2026) {
  try {
    const raw = await fs.readFile(getDiskPathForYear(year), 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return null;
    }
    throw err;
  }
}

let writeQueue = Promise.resolve();
function writeStateToDiskAtomic(state, year = 2026) {
  const filePath = getDiskPathForYear(year);
  writeQueue = writeQueue.then(async () => {
    await ensureDataDir(filePath);
    const tmpPath = `${filePath}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    await fs.rename(tmpPath, filePath);
  });
  return writeQueue;
}

/* ------------------------------- API Routes ------------------------------- */
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storage: USE_UPSTASH ? 'upstash-redis' : 'local-disk',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/state', async (req, res) => {
  try {
    const year = getYear(req);
    const data = USE_UPSTASH ? await readStateFromUpstash(year) : await readStateFromDisk(year);
    res.json({
      ok: true,
      storage: USE_UPSTASH ? 'upstash-redis' : 'local-disk',
      data,
    });
  } catch (err) {
    console.error('Failed to read state:', err);
    res.status(500).json({ ok: false, error: 'Failed to read state' });
  }
});

// Merge-safe per-member update so two friends editing at the same time never overwrite each other
app.put('/api/state/member/:memberId', async (req, res) => {
  try {
    const year = getYear(req);
    const { memberId } = req.params;
    const memberPayload = req.body;
    if (!memberPayload || typeof memberPayload !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid member payload' });
    }

    if (USE_UPSTASH) {
      const data = await writeMemberToUpstash(memberId, memberPayload, year);
      return res.json({ ok: true, storage: 'upstash-redis', data });
    }

    const existing = (await readStateFromDisk(year)) || {
      members: {},
      updatedAt: new Date().toISOString(),
    };
    existing.members = existing.members || {};
    existing.members[memberId] = {
      ...memberPayload,
      lastUpdated: new Date().toISOString(),
    };
    existing.updatedAt = new Date().toISOString();
    await writeStateToDiskAtomic(existing, year);
    res.json({ ok: true, storage: 'local-disk', data: existing });
  } catch (err) {
    console.error('Failed to update member:', err);
    res.status(500).json({ ok: false, error: 'Failed to save member state' });
  }
});

// Full state replace / import
app.put('/api/state', async (req, res) => {
  try {
    const year = getYear(req);
    const payload = req.body;
    if (!payload || typeof payload !== 'object' || !payload.members) {
      return res.status(400).json({ ok: false, error: 'Invalid state payload' });
    }

    if (USE_UPSTASH) {
      const data = await writeFullStateToUpstash(payload, year);
      return res.json({ ok: true, storage: 'upstash-redis', data });
    }

    payload.updatedAt = new Date().toISOString();
    await writeStateToDiskAtomic(payload, year);
    res.json({ ok: true, storage: 'local-disk', data: payload });
  } catch (err) {
    console.error('Failed to write full state:', err);
    res.status(500).json({ ok: false, error: 'Failed to save state' });
  }
});

// Serve built frontend in production (Render)
app.use(express.static(DIST_DIR));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Puree Cell 2026 server running on http://localhost:${PORT}`);
  console.log(
    USE_UPSTASH
      ? `Cloud storage: Upstash Redis (${REDIS_HASH_KEY})`
      : `Local disk storage: ${DATA_PATH}`
  );
});
