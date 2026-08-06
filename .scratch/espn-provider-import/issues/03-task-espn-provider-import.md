# Ship ESPN Provider schema and import pipeline

Part of: [Add ESPN as a first-class Provider (import)](../map.md)

Type: task
Status: resolved
Blocked by:

## Question

Add `espn` as a Provider end-to-end for history import: schema/validators, import lib + Convex mutations (Sleeper-shaped), runtime CLI (`--slug`, `--espn-league-id`, cookie env `ESPN_SWID` / `ESPN_S2`; defaults **`esportes-americanos`** + **`143823`**), fail-fast on any year that already has a Season, import only complete years (**2018–2023** for this id), persist `espnExternalLeagueId` after success, download team logos to Convex storage, update [`CONTEXT.md`](../../../CONTEXT.md) Provider glossary, and successfully import into the already-provisioned `esportes-americanos` League.

API facts: [Research ESPN Fantasy API for history import](02-research-espn-api.md) / [research/espn-api.md](../research/espn-api.md). Destination: [Grill WYML ESPN destination after zero gap years](05-grill-wyml-espn-destination.md).

## Answer

Shipped and verified against local Convex:

- **Schema / domain:** `providerValidator` includes `espn`; optional `leagues.espnExternalLeagueId` (no sync fields); [`CONTEXT.md`](../../../CONTEXT.md) Provider glossary updated; teardown/import profile = Sleeper-like `upsertByExternalId` + `replaceChildrenKeepOwners`.
- **Import stack:** `convex/lib/espnApi.ts`, `convex/lib/espnImport.ts` (+ tests), `convex/espnImport.ts` mutations, `convex/espnImportActions.ts` `backfillLeague` (year-at-a-time for 64MB action limit; draft names fall back to `Player {id}` — no kona bulk fetch).
- **CLI:** `pnpm run import:espn` → `script/import-espn.mjs`; flags `--slug` / `--espn-league-id`; cookies from `ESPN_SWID` / `ESPN_S2` in `.env.local` (passed as action args only; argv redacted on CLI failure).
- **Defaults:** `esportes-americanos` + `143823`. League provisioned once via `archiveBootstrap:ensureEsportesAmericanosLeague` (not called by the importer).
- **Import result:** complete years **2018–2023** written; **2024–2025** skipped incomplete; `espnExternalLeagueId=143823` set. Summary: [esportes-americanos-espn-import-summary.json](../esportes-americanos-espn-import-summary.json). Some remote logos 404/403 — storage falls back to original URL.
- **UI unions:** minimal `espn` labels in provider-era / analytics filter / season chips so typecheck passes; polish left to [Surface ESPN in archive and analytics UI](04-task-espn-archive-ui.md).
