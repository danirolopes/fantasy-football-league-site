# Rebuild the multi-league fantasy archive

Label: `wayfinder:map`

## Destination

A polished, multi-league fantasy archive site (convexplate-based) where Platform Admins provision Leagues; Leagues are public by default (League Admin can privatize); Members sign in with Google, belong to multiple Leagues, browse unified NFL Fantasy + Sleeper history with weekly sync, use career/season analytics, and interact via profiles, reactions, and comments — starting with Watch Your Mouth as the first provisioned League. Done includes polish and the agreed analytics bar, not a bare MVP.

## Notes

- **Execution is in scope** for this map (destination is the working site, not only a spec).
- Domain: read/update root [`CONTEXT.md`](../../CONTEXT.md). Skills: grilling, domain-modeling, research, prototype; for build work follow convexplate conventions in `/Users/danirolopes/WorkProjects/convexplate`.
- **Standing preferences locked while charting:**
  - Replace Next.js `site/` with a convexplate downstream; keep `data/` as re-importable raw archive; Convex is system of record.
  - League ≡ Organization (tenancy); League creation is Platform-Admin provisioned in v1.
  - Public by default; League Admin may make private.
  - Owners always exist from imported history; Members Claim an Owner to act; explicit Owner linking across Providers (never auto-match NFL/Sleeper IDs or names).
  - Sleeper: store league id; public API; weekly sync. NFL Fantasy: JSON import only.
  - Analytics must-haves: all-time standings, championships, head-to-head, points leaders, season comparisons, per-Owner career pages.
  - Interactions: profiles, reactions on notable moments, comments on weeks/Matchups.
  - UI: default PT-BR via [General Translation](https://github.com/generaltranslation/gt), English optional; code/docs in English.
  - Auth: Google OAuth only (plate default). Visual: league-archive / storytelling, not B2B admin chrome. Deploy path: follow plate (Railway) unless later decided otherwise.

## Decisions so far

<!-- one line per closed ticket: gist + link -->
- [Research Sleeper API for history and weekly sync](issues/01-research-sleeper-api.md) — Public unauth API: walk `previous_league_id` for history, weekly re-pull matchups/rosters/brackets; analytics aggregated locally (no standings/career endpoints).
- [Research convexplate downstream port into this repo](issues/03-research-convexplate-port.md) — Overlay plate at root (`client/`/`convex/`/…); keep `data/` + `CONTEXT.md`; delete `site/` after setup

## Not yet specified

- Product/brand name and public URL
- Information architecture (nav, season vs career vs league home)
- Whether draft picks are first-class in the v1 import schema (files exist under `data/`)
- Comment/reaction moderation and abuse rules
- Exact weekly sync schedule (which weekday/time) and failure alerting
- GT translation workflow in CI / how locale preference is stored
- Production env/secrets layout beyond plate defaults
- How seasons from only-Sleeper leagues present vs dual-Provider leagues like Watch Your Mouth

## Out of scope

- Self-serve League creation (Platform Admin provisions for now)
- Live in-week scoring / second-by-second scoreboard
- Live NFL Fantasy API (legacy JSON only)
- Auto-matching Owners across Providers by name or native IDs
- Email/password or magic-link auth in v1
- Deep draft/trade “advanced metrics” beyond the agreed analytics bar
