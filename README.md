# Fantasy HoF

Multi-league fantasy football archive (Fantasy HoF). Built on a convexplate downstream — Vite + Convex + Google OAuth.

Historical league JSON and extractors live under `data/` (re-importable raw archive). Convex is the system of record after import.

## Quick start

```bash
pnpm install
pnpm run setup
pnpm run dev:all
```

Open `http://localhost:5173`. See [SETUP.md](./SETUP.md) for the full plate setup guide.

## Product context

- Glossary: [CONTEXT.md](./CONTEXT.md)
- Wayfinder map: [`.scratch/league-archive-rebuild/map.md`](./.scratch/league-archive-rebuild/map.md)
