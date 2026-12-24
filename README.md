# Leonida Guide — GTA 6 wiki

Fan-made GTA 6 wiki: short guide videos from YouTube and TikTok turned into clear step-by-step guides in Russian, English and Polish.

> Status: clickable mock-up on demo data. Backend (Supabase), admin panel and the ingestion pipeline are next. See `CLAUDE.md` for the full plan.

## Run locally

Requirements: Node.js 20+ and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:3000/ru
```

Production build (pages open instantly, unlike dev mode):

```bash
pnpm build && pnpm --filter web start
```

## Database (Supabase)

1. Copy `.env.example` to `.env.local` and fill in the Supabase values and `ADMIN_EMAILS`.
2. Create the tables and access rules, then the categories and admin list:

```bash
pnpm db:migrate   # applies packages/db/migrations (tables + row-level security)
pnpm db:seed      # categories + ADMIN_EMAILS
pnpm test         # schema + RLS tests (in-memory Postgres, no keys needed)
```

To change the schema: edit `packages/db/src/schema.ts`, run `pnpm db:generate`, review the new SQL file, then `pnpm db:migrate`.

## Pipeline (one video)

Needs `YOUTUBE_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` and `DATABASE_URL` in `.env.local`.

```bash
pnpm worker:run --video https://youtube.com/shorts/<id>   # → a draft post in the database
pnpm worker:run --video <id> --force                      # redo a video already processed
pnpm worker:run --import-topics                            # topics to search for, from the map finds
pnpm worker:run --discover --dry-run                       # what a batch run would pick up (no LLM calls)
pnpm worker:run --discover                                 # search → filter → process the queue (also runs twice a day in GitHub Actions)
```

## Admin (`/admin`)

1. In Supabase: **Authentication → Users → Add user** with your email (sign-ups are closed), and make sure the same email is in `ADMIN_EMAILS` (`pnpm db:seed`).
2. **Authentication → URL Configuration**: Site URL `http://localhost:3000`, Redirect URLs add `http://localhost:3000/admin/` (later also the production URL).
3. `pnpm --filter web dev`, open http://localhost:3000/admin/ and sign in with the emailed link.

## Structure

- `apps/web` — Next.js 15 site (App Router, next-intl, Tailwind v4, Leaflet)
  - `lib/data.ts` — demo data (mirrors the planned DB schema)
  - `lib/map-config.ts` — map image / tiles source
  - `messages/` — UI strings for ru / en / pl
- `apps/worker` — ingestion pipeline: YouTube metadata → Gemini watches the video → Claude writes the guide (ru/en/pl) → draft
- `packages/db` — Drizzle schema, SQL migrations (incl. RLS), client, seed
- `packages/shared` — Zod schemas for the pipeline (Gemini analysis, Claude guide), locales, categories
- `scripts/make-preview.sh` — static export for hosted previews
- `.claude/agents/` — Claude Code subagents: designer, frontend-dev, backend-dev, qa-tester

## Credits

GTA VI map tiles, region data and places (GTA VI Landmarks Data): GTADB.ORG and contributors — https://map.gtadb.org — CC BY 4.0. Region outlines are derived (approximated) from that data.

## Disclaimer

Fan site. Not affiliated with Rockstar Games or Take-Two Interactive. Video creators are credited in every guide.
