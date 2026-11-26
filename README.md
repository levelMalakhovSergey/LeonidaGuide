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

## Structure

- `apps/web` — Next.js 15 site (App Router, next-intl, Tailwind v4, Leaflet)
  - `lib/data.ts` — demo data (mirrors the planned DB schema)
  - `lib/map-config.ts` — map image / tiles source
  - `messages/` — UI strings for ru / en / pl
- `scripts/make-preview.sh` — static export for hosted previews
- `.claude/agents/` — Claude Code subagents: designer, frontend-dev, backend-dev, qa-tester

## Credits

GTA VI map tiles, region data and places (GTA VI Landmarks Data): GTADB.ORG and contributors — https://map.gtadb.org — CC BY 4.0. Region outlines are derived (approximated) from that data.

## Disclaimer

Fan site. Not affiliated with Rockstar Games or Take-Two Interactive. Video creators are credited in every guide.
