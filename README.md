# PUREE CELL // 2026 Resolutions & Wrapped

Interactive 2026 resolution tracker & Spotify Wrapped-style year-end experience for **Puree Cell Group** (**Prakhar, Anirudh, Akash & Akhand**).

## Features
- **All 69 resolutions preloaded** verbatim from the Puree Cell 2026 doc, organized by category with smart numeric counters (`50 movies`, `1900 CF`, `180 mangas`, `300 days diary`, etc.).
- **Rich progress states**: `Crushed`, `In Progress`, `Plot Twist`, `Cooked`, `Pending` + inline story notes + Bonus W's + Year-End Liner Notes.
- **Group Board**: Live leaderboard, Shared Quests Showdown (Codeforces Rating War, Anti-Vibe-Coding Pact, Cinema Marathon, Research Papers, Offers), and Superlatives.
- **Spotify Wrapped Experience (Per Person & Per Group)**: 8-slide animated story deck for each member and for the whole group, ending with a **downloadable PNG Wrapped poster card**.
- **Permanent Free Cloud Sync (Upstash Redis)**: Works on both **Render Free Tier** (never wipes on sleep!) and **GitHub Pages**, with atomic per-member saving so two friends editing at the same time never overwrite each other.

## Local Development
```bash
npm install
npm run build
npm start
# Open http://localhost:3001
```

## Free Permanent Cloud Storage Setup (2 Minutes — Upstash Redis)
1. Go to [console.upstash.com](https://console.upstash.com) (free tier, no credit card required).
2. Click **Create Database** → pick any region → Free plan.
3. Copy **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN** from the REST API section.

### Option A: Deploy to Render (Recommended — keeps token secret on server)
1. Push this repo to GitHub.
2. On [Render](https://render.com), click **New + → Blueprint** (or **Web Service**) and connect the repo.
3. Add the two Environment Variables in Render:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
4. Deploy and share the URL! The navbar will show **Cloud Synced (Permanent)**, and all 4 friends' edits persist forever even when Render's free tier sleeps.

### Option B: Deploy to GitHub Pages (Static + Free Cloud Sync)
1. Push this repo to GitHub (`main` branch).
2. In GitHub repo **Settings → Secrets and variables → Actions**, add:
   - `VITE_UPSTASH_REDIS_REST_URL`
   - `VITE_UPSTASH_REDIS_REST_TOKEN`
3. In **Settings → Pages**, set Source to **GitHub Actions**.
4. Done! (Without those secrets, GitHub Pages still works using `localStorage` + **Sync / Share** codes.)
