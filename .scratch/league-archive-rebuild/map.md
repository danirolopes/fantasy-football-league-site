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
  - Public by default; League Admin may make private. Private = Members-only history (soft name gate), not unlisted-open-by-URL; public directory lists public Leagues only; public Leagues allow anonymous read of archive + comments.
  - Owners always exist from imported history; Members Claim an Owner for “mine” identity (not to interact); explicit Owner linking across Providers (never auto-match NFL/Sleeper IDs or names).
  - Interactions: any League Member may comment/react; Claim optional; moderation = hard-delete comments (author / League Admin / Platform Admin); no report/rate-limit/profanity/mute/ban in v1.
  - Sleeper: store league id; public API; weekly sync. NFL Fantasy: JSON import only.
  - Analytics: hub + standalone pages — League records (all-time standings, F1 placement-points, top-10 scoring/blowout/margin), Season records (best/worst/lucky/unlucky campaigns), Rivalry (H2H only); per-Owner careers under Owners; no championships page; no trade/transaction boards in v1 (see ADR 0006).
  - Surfaces: profiles, reactions on notable moments, comments on weeks/Matchups.
  - UI: default PT-BR via [General Translation](https://github.com/generaltranslation/gt), English optional; code/docs in English.
  - Auth: Google OAuth only; first activation requires a League Invite Link (not plate’s email-provision gate); returning Members and `PLATFORM_ADMIN_EMAILS` sign in without a link. Visual: league-archive / storytelling, not B2B admin chrome. Deploy path: Vercel (static Vite SPA) + Convex cloud (`pnpm run deploy:vercel`).
  - Brand: **Fantasy HoF** wordmark; PT-BR pitch “Hall of Fame do seu Fantasy”; production host `fantasy.danirolopes.com.br`; Leagues stay path-based (`/league/:slug`).

## Decisions so far

<!-- one line per closed ticket: gist + link -->
- [Research General Translation with Vite/React](issues/02-research-gt-vite-react.md) — `gt-react` + `initializeGTSPA` on the Vite SPA (source `en`, target `pt-BR`); skip Next/`gt-tanstack-start`
- [Research Sleeper API for history and weekly sync](issues/01-research-sleeper-api.md) — Public unauth API: walk `previous_league_id` for history, weekly re-pull matchups/rosters/brackets; analytics aggregated locally (no standings/career endpoints).
- [Research convexplate downstream port into this repo](issues/03-research-convexplate-port.md) — Overlay plate at root (`client/`/`convex/`/…); keep `data/` + `CONTEXT.md`; delete `site/` after setup
- [Grill unified history data model](issues/06-grill-history-data-model.md) — League/Season/Owner+ProviderRef/Team(+results)/Matchup/LineupSlot/DraftPick/Claim; one Season/year/Provider; draft browseable without draft analytics; Sleeper sync pointer on League
- [Grill Owner linking and Claim migration for Watch Your Mouth](issues/07-grill-owner-claim-migration.md) — Import Teams first; NFL = Owner/season-slot then Admin merge in Convex; Sleeper = Owner/`user_id`; self-Claim + Admin remove; block merge if both Claimed
- [Obtain Watch Your Mouth Sleeper league id](issues/04-task-wyml-sleeper-league-id.md) — Current id `1317214286652657664` (2026 pre_draft); chain 2022–2026 via `previous_league_id`
- [Prototype league-archive visual direction](issues/05-prototype-archive-visual-direction.md) — Mix A+C: champion-chronicle home (hero + title timeline) with an Owner wall; season/career as editorial chapters; per-League palette (WYML = black/gray/white + gold)
- [Grill implementation sequence to the working site](issues/08-grill-implementation-sequence.md) — 7 slices: port → i18n+design tokens → NFL import+public archive → Sleeper backfill+weekly sync → analytics → social → polish; history before analytics before social; i18n and visual language from the start
- [Extract NFL Fantasy team logos for self-hosting](issues/09-task-extract-nfl-fantasy-logos.md) — `scripts/extract-nfl-fantasy-logos.mjs` + `assets/logos/manifest.json`; 16/34 fetched; 17 custom logos lost (dead `image.fantasy.nfl.com` host, no Wayback) → import falls back to initials/DEF for `file: null`
- [Grill weekly sync schedule and failure alerting](issues/10-grill-weekly-sync-schedule.md) — Tue ~6am ET year-round; 5 hourly retries on failure; Convex logs + amber stale-badge after 8 days since last success; Platform/League Admin manual trigger
- [Grill comment/reaction moderation and abuse rules](issues/11-grill-moderation-rules.md) — Member-gated interact; Claim = “mine” only; hard-delete comments (author/League/Platform Admin); reaction self-toggle; no report/rate-limit/filter/mute/ban
- [Grill how Members join a League](issues/12-grill-league-membership-join.md) — Invite Link only (public=private); reusable+rotatable; link-gated first OAuth; first joiner = League Admin; leave/remove allowed; Platform Admin bypass
- [Grill public vs private League browse access](issues/13-grill-league-visibility-browse.md) — Private = Members-only history + soft name gate + hidden from directory; public = full archive + read-only comments; Platform Admin bypass; Owner careers follow archive rule
- [Grill information architecture](issues/14-grill-information-architecture.md) — `/` product home + Member League redirect; archive under `/league/:slug` (Home/Seasons/Owners/Analytics); categorized analytics hub; Claim on League entry
- [Grill product brand name and public URL](issues/15-grill-product-brand-and-url.md) — Fantasy HoF + “Hall of Fame do seu Fantasy”; host `fantasy.danirolopes.com.br`; path-based Leagues
- [Port convexplate into this repo](issues/16-task-port-convexplate.md) — Plate at root (`995e8f16…`); `setup` + `dev:all` + `check` green; `site/` gone; kept `data/` / `CONTEXT.md` / `.scratch/`
- [Grill analytics metric definitions](issues/17-grill-analytics-metric-definitions.md) — Win% `(W+0.5T)/GP` over reg+playoff Matchups; campaigns/luck/all-time/top-10/H2H defined; F1 placement-points career board; trades/txns out of v1 (ADR 0006)
- [Wire GT i18n and design foundation](issues/18-task-i18n-design-foundation.md) — `gt-react` + `initializeGTSPA` (en→pt-BR, cookie + first-visit PT-BR); Oswald/Archivo Black + serif; HoF + WYML league CSS tokens; sign-in shell boots
- [Schema, NFL Fantasy import, and public archive](issues/19-task-nfl-import-public-archive.md) — History schema + WYML provisioned (`watch-your-mouth`); 2015–2021 NFL import; public `/league/:slug` chronicle home + seasons/standings
- [Grill Claim-prompt UX on League entry](issues/20-grill-claim-prompt-ux.md) — Blocking Claim modal (in-modal pick) or session Skip; any League route; same UX first join + later; Esc=Skip, no backdrop dismiss
- [Grill Provider-switch presentation across Seasons](issues/21-grill-provider-switch-presentation.md) — Era dividers on home/Seasons; Season icon+tooltip only if switched; careers = one Owner doc (no twin UI); analytics All + optional Provider filter
- [Sleeper backfill and weekly sync](issues/22-task-sleeper-backfill-weekly-sync.md) — WYML 2022–2026 via `previous_league_id`; Tue ~6am ET cron + retries/stale badge; Owners by `user_id`; era dividers live
- [Ship analytics surfaces on unified history](issues/23-task-analytics-surfaces.md) — Hub + League/Season/Rivalry boards + Owner careers; ADR 0006 metrics; optional Provider filter
- [Ship social layer (Claim, profiles, reactions, comments)](issues/24-task-social-layer.md) — Invite Link redeem + Claim modal + profiles + matchup/week comments + reactions; multi-League membership
- [Polish pass to destination bar](issues/25-task-polish-destination.md) — Product home + directory/redirect + League switcher; full Owners wall; Settings visibility/Claim-admin; empty/loading/error + mobile nav; e2e on archive chrome
- [Ship League Admin Owner-merge UI](issues/26-task-owner-merge-ui.md) — Settings Merge Owners; `owners.mergeOwners` moves Teams/refs/Claim; block both-Claimed; optional rename; no undo
- [Ship draft browse pages](issues/27-task-draft-browse.md) — `/seasons/:year/draft` + `listSeasonDraftPicks`; Season/Matchup links; empty state; no analytics
- [Fill PT-BR translations via gt translate (+ CI)](issues/28-task-gt-translate-ci.md) — in-repo `_gt/pt-BR.json` (186 keys); `pnpm translate` + CI empty-stub check; no GT secrets in vite build
- [Interface, UX flow, and writing polish pass](issues/29-task-interface-ux-writing-pass.md) — auth/gated blanks fixed; Champions + CTA copy; Empty slot; switcher a11y; empty-state next actions; PT-BR → 192 keys
- [Grill League Members list in Settings](issues/30-grill-league-members-settings.md) — Settings Members (role/Claim/remove); Owners Claim-on only; Admin-only Claim clear; leave UI deferred

## Not yet specified

<!-- Destination bar met; remaining fog is post-destination follow-up -->
- Production env/secrets layout beyond plate defaults (incl. optional `VITE_GT_*`)
- Toast i18n; Provider filter label i18n; archive vs shadcn radius consistency; horizontal nav/year-tab scroll hints
- Member Leave League UI (domain rule ready: leave clears Claim)

## Out of scope

- Self-serve League creation (Platform Admin provisions for now)
- Live in-week scoring / second-by-second scoreboard
- Live NFL Fantasy API (legacy JSON only)
- Auto-matching Owners across Providers by name or native IDs
- Email/password or magic-link auth in v1
- Deep draft/trade “advanced metrics” beyond the agreed analytics bar
- Draft analytics in v1 (draft results are imported for browse only)
- Trade / transaction analytics boards in v1 (season totals + rivalry “most trades with”) — deferred; NFL JSON lacks counterparties
