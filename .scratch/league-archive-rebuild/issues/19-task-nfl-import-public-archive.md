# Schema, NFL Fantasy import, and public archive

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 18, 06, 09, 14, 07

## Question

Execute slice 3 of the implementation sequence ([ticket 08](08-grill-implementation-sequence.md)): land the history schema from [ticket 06](06-grill-history-data-model.md), Platform-Admin provision Watch Your Mouth, import 2015–2021 NFL Fantasy JSON from `data/` (logos via [ticket 09](09-task-extract-nfl-fantasy-logos.md), Owner/Claim rules from [ticket 07](07-grill-owner-claim-migration.md)), and ship the public archive surfaces under `/league/:slug` per [ticket 14](14-grill-information-architecture.md) — champion-chronicle home, seasons, standings — bilingual and on the design tokens from [ticket 18](18-task-i18n-design-foundation.md).

## Checklist

- [x] Convex schema for League/Season/Owner(+ProviderRef)/Team/Matchup/LineupSlot/DraftPick/Claim (+ sync pointer fields)
- [x] Platform Admin can provision WYML (League ≡ Organization)
- [x] NFL Fantasy import from `data/WatchYourMouthLeague/2015–2021` into Convex
- [x] Public archive: League Home (hero + title timeline + Owner wall), Seasons, standings chapters
- [x] Self-hosted logos / initials fallback; GT-marked copy on new surfaces

## Answer

Slice 3 landed:

**Schema** (`convex/schema.ts`): `leagues` (org-linked + visibility/palette + Sleeper sync fields), `seasons`, `owners`, `ownerProviderRefs`, `teams` (standings on Team), `matchups`, `lineupSlots`, `draftPicks`, `claims`.

**Provision / import**
- `leagues.provisionLeague` (Platform Admin) + internal `archiveBootstrap:ensureWatchYourMouthLeague`
- Pure parser `convex/lib/nflFantasyImport.ts` (one Owner per season slot; empty roster slots dropped)
- Chunked writers `nflImport:importNflSeasonTeams|MatchupBatch|DraftBatch`
- Script: `pnpm run import:wyml-nfl` — provisioned slug `watch-your-mouth`, imported 2015–2021 (595 matchups, logos → `client/public/archive/wyml/logos/`)
- Summary: `.scratch/league-archive-rebuild/wyml-import-summary.json`

**Public archive**
- Routes: `/league/:slug` (Home champion-chronicle + Owner wall), `/seasons`, `/seasons/:year` standings chapters; Owners/Analytics stubs
- Queries: `leagues.getLeagueHome`, `listSeasonYears`, `getSeasonStandings`, `listPublicLeagues` (public browse; private soft-gate)
- WYML palette via `data-league-palette`; GT `<T>` on new copy

Browse: `/league/watch-your-mouth`
