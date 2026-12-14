# CourseTrack

CourseTrack is a fast, multilingual (EN / FR) academic task, deadline, and schedule manager built on a modern **\$0 free-tier** full-stack architecture:

- **Frontend**: React 18 + Vite 6 + Vanilla CSS (zero heavy UI/calendar/i18n bloat)
- **Backend**: TypeScript + **Hono** + **Zod** + **Drizzle ORM** (**PostgreSQL / Neon Serverless**)
- **Auth**: Edge-compatible Web Crypto PBKDF2 + HMAC-SHA256 Bearer tokens with multi-user data isolation & 1-click Instant Demo
- **Live Demo**: `https://imcuky.github.io/course-track/`

## Local Development (Zero-Config)

```bash
npm install
npm --prefix backend install

# Run Hono TypeScript API on :5000 (auto local JSON store when DATABASE_URL is unset)
npm --prefix backend run dev

# Run Vite dev server on :3000 (proxies /api -> :5000)
npm run dev
```

## Production \$0 Deployment (Cloudflare Workers + Neon PostgreSQL)

```bash
# 1. Push Drizzle PostgreSQL schema to Neon (free tier)
DATABASE_URL="postgres://..." npm --prefix backend run db:push

# 2. Deploy Hono API to Cloudflare Workers (free 100k req/day)
cd backend && npx wrangler secret put DATABASE_URL && npx wrangler secret put AUTH_SECRET && npx wrangler deploy

# 3. Point GitHub Pages repo variable VITE_API_URL to your Worker URL (optional; works standalone without it)
```

## Verification

```bash
npm --prefix backend run typecheck
npm --prefix backend test
npm run build
```
