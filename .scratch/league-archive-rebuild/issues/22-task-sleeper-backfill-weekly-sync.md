# Sleeper backfill and weekly sync

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 19, 01, 04, 10

## Question

Execute slice 4 of the implementation sequence ([ticket 08](08-grill-implementation-sequence.md)): backfill Watch Your Mouth Sleeper seasons 2022–2026 via the `previous_league_id` chain (current id from [ticket 04](04-task-wyml-sleeper-league-id.md)), attach the sync pointer on the League, and land the Tue ~6am ET weekly re-pull + retry/stale-badge rules from [ticket 10](10-grill-weekly-sync-schedule.md) so unified NFL+Sleeper history is browseable before kickoff.

## Checklist

- [x] Fetch + persist Sleeper seasons onto existing history schema (Owners by `user_id`; Teams/Matchups/LineupSlots/DraftPicks)
- [x] Store active Sleeper league id + sync meta on League
- [x] Cron: Tue ~6am ET; 5 hourly retries; amber stale badge after 8 days; Platform/League Admin manual trigger
- [x] Public archive years 2022–2026 appear on Home timeline / Seasons

## Answer

Slice 4 landed:

**Import / sync**
- Pure mapper `convex/lib/sleeperImport.ts` + API helpers `convex/lib/sleeperApi.ts`
- Writers `convex/sleeperImport.ts` — upsert Owners by Sleeper `user_id`; clear/replace season children without deleting Claims-ready Owner docs
- Orchestration `convex/sleeperSync.ts` — backfill walk + weekly current-season sync; successor discovery on season roll; 5× hourly retries
- Crons `convex/crons.ts` — Tue 10:00 & 11:00 UTC gated to America/New_York 6am
- Manual `sleeperSync:triggerSync` (Platform Admin any League / League Admin own League)
- Script: `pnpm run import:wyml-sleeper` — WYML years **2022–2026** imported; active id `1317214286652657664`
- Summary: `.scratch/league-archive-rebuild/wyml-sleeper-import-summary.json`

**UI**
- Stale badge in League chrome (“Data as of …”, amber after 8 days) from `sleeperSyncLastSuccessAt`
- Era dividers on Home title line + Seasons index; Season provider icon when switched
- `listSeasonYears` returns `{ year, provider }[]` — confirmed 2015–2021 NFL + 2022–2026 Sleeper

Browse: `/league/watch-your-mouth`
