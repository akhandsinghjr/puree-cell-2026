import { AppState, MemberId, MemberProfile } from '../types';
import { AppYear, createInitialState, MEMBER_ORDER } from '../data/initialData';

// Optional direct client-side Upstash Redis (for static GitHub Pages deploys)
const CLIENT_UPSTASH_URL = (import.meta.env.VITE_UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
const CLIENT_UPSTASH_TOKEN = import.meta.env.VITE_UPSTASH_REDIS_REST_TOKEN || '';
const HAS_CLIENT_UPSTASH = Boolean(CLIENT_UPSTASH_URL && CLIENT_UPSTASH_TOKEN);

export type SyncMode = 'cloud-server' | 'cloud-direct' | 'server' | 'local';

function getLocalKey(year: AppYear): string {
  return year === 2026 ? 'puree_cell_2026_state_v1' : `puree_cell_${year}_state_v1`;
}

function getRedisHashKey(year: AppYear): string {
  if (year === 2026) {
    return import.meta.env.VITE_UPSTASH_REDIS_KEY || 'puree_cell_2026:members';
  }
  return `puree_cell_${year}:members`;
}

async function clientUpstashCommand(args: string[]) {
  const res = await fetch(CLIENT_UPSTASH_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${CLIENT_UPSTASH_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  return res.json();
}

async function readStateFromClientUpstash(year: AppYear): Promise<Partial<AppState> | null> {
  const { result } = await clientUpstashCommand(['HGETALL', getRedisHashKey(year)]);
  if (!Array.isArray(result) || result.length === 0) return null;
  const members: Record<string, MemberProfile> = {};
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
        // ignore malformed
      }
    }
  }
  if (Object.keys(members).length === 0) return null;
  return { members: members as Record<MemberId, MemberProfile>, updatedAt };
}

export function mergeWithInitial(saved: Partial<AppState> | null, year: AppYear = 2026): AppState {
  const base = createInitialState(year);
  if (!saved || !saved.members) return base;

  for (const id of MEMBER_ORDER) {
    const incoming = saved.members[id];
    if (!incoming) continue;

    if (year === 2027) {
      // In 2027, all resolutions are user-created
      base.members[id] = {
        ...base.members[id],
        resolutions: Array.isArray(incoming.resolutions) ? incoming.resolutions : [],
        timeCapsule: incoming.timeCapsule || undefined,
        reflection: {
          ...base.members[id].reflection,
          ...(incoming.reflection || {}),
        },
        lastUpdated: incoming.lastUpdated,
      };
      continue;
    }

    const incomingById = new Map((incoming.resolutions || []).map((r) => [r.id, r]));
    const mergedResolutions = base.members[id].resolutions.map((defRes) => {
      const savedRes = incomingById.get(defRes.id);
      if (!savedRes) return defRes;
      return {
        ...defRes,
        status: savedRes.status ?? defRes.status,
        progress: typeof savedRes.progress === 'number' ? savedRes.progress : defRes.progress,
        note: typeof savedRes.note === 'string' ? savedRes.note : defRes.note,
        entries: Array.isArray(savedRes.entries) ? savedRes.entries : defRes.entries,
        metric: defRes.metric
          ? {
              ...defRes.metric,
              current:
                typeof savedRes.metric?.current === 'number'
                  ? savedRes.metric.current
                  : defRes.metric.current,
            }
          : undefined,
      };
    });

    const bonusResolutions = (incoming.resolutions || []).filter(
      (r) => r.isBonus && !base.members[id].resolutions.some((d) => d.id === r.id)
    );

    base.members[id] = {
      ...base.members[id],
      resolutions: [...mergedResolutions, ...bonusResolutions],
      resolutions2027: Array.isArray(incoming.resolutions2027) ? incoming.resolutions2027 : [],
      timeCapsule: incoming.timeCapsule || undefined,
      reflection: {
        ...base.members[id].reflection,
        ...(incoming.reflection || {}),
      },
      lastUpdated: incoming.lastUpdated,
    };
  }

  base.updatedAt = saved.updatedAt || base.updatedAt;
  return base;
}

export async function loadInitialState(
  year: AppYear = 2026
): Promise<{ state: AppState; mode: SyncMode }> {
  // 1. Try Express backend first (Render / local server)
  try {
    const res = await fetch(`./api/state?year=${year}`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (json && json.ok) {
          const merged = mergeWithInitial(json.data, year);
          saveToLocal(merged, year);
          return {
            state: merged,
            mode: json.storage === 'upstash-redis' ? 'cloud-server' : 'server',
          };
        }
      }
    }
  } catch {
    // No backend server — check direct Upstash or localStorage
  }

  // 2. Try direct Upstash Redis (for static GitHub Pages deploy with VITE_UPSTASH_* secrets)
  if (HAS_CLIENT_UPSTASH) {
    try {
      const cloudData = await readStateFromClientUpstash(year);
      const merged = mergeWithInitial(cloudData, year);
      saveToLocal(merged, year);
      return { state: merged, mode: 'cloud-direct' };
    } catch {
      // Fallback to localStorage
    }
  }

  // 3. Fallback to localStorage
  try {
    const raw = localStorage.getItem(getLocalKey(year));
    if (raw) {
      const parsed = JSON.parse(raw);
      return { state: mergeWithInitial(parsed, year), mode: 'local' };
    }
  } catch {
    // ignore corrupt local storage
  }

  return { state: createInitialState(year), mode: 'local' };
}

export function saveToLocal(state: AppState, year: AppYear = 2026) {
  try {
    localStorage.setItem(getLocalKey(year), JSON.stringify(state));
  } catch {
    // quota exceeded or private browsing
  }
}

export async function saveMemberRemote(
  mode: SyncMode,
  memberId: MemberId,
  member: MemberProfile,
  year: AppYear = 2026
): Promise<boolean> {
  if (mode === 'cloud-server' || mode === 'server') {
    try {
      const res = await fetch(`./api/state/member/${memberId}?year=${year}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(member),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  if (mode === 'cloud-direct' && HAS_CLIENT_UPSTASH) {
    try {
      const now = new Date().toISOString();
      await clientUpstashCommand([
        'HSET',
        getRedisHashKey(year),
        memberId,
        JSON.stringify({ ...member, lastUpdated: now }),
        '__updatedAt',
        now,
      ]);
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

export async function saveFullStateRemote(
  mode: SyncMode,
  state: AppState,
  year: AppYear = 2026
): Promise<boolean> {
  if (mode === 'cloud-server' || mode === 'server') {
    try {
      const res = await fetch(`./api/state?year=${year}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  if (mode === 'cloud-direct' && HAS_CLIENT_UPSTASH) {
    try {
      const now = new Date().toISOString();
      const args = ['HSET', getRedisHashKey(year), '__updatedAt', now];
      for (const id of MEMBER_ORDER) {
        args.push(id, JSON.stringify(state.members[id]));
      }
      await clientUpstashCommand(args);
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

/** Encode a single member's progress into a compact shareable code for WhatsApp/Discord */
export function encodeMemberSyncCode(member: MemberProfile): string {
  const payload = {
    type: 'puree-member-v1',
    memberId: member.id,
    member,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return `PUREE26:${btoa(binary)}`;
}

/** Decode a friend's shared code */
export function decodeMemberSyncCode(
  code: string
): { memberId: MemberId; member: MemberProfile } | null {
  try {
    const trimmed = code.trim();
    const rawB64 = trimmed.startsWith('PUREE26:') ? trimmed.slice('PUREE26:'.length) : trimmed;
    const binary = atob(rawB64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (
      parsed &&
      parsed.type === 'puree-member-v1' &&
      MEMBER_ORDER.includes(parsed.memberId) &&
      parsed.member
    ) {
      return { memberId: parsed.memberId, member: parsed.member };
    }
    return null;
  } catch {
    return null;
  }
}
