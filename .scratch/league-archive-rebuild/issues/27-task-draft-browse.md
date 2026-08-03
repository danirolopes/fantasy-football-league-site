# Ship draft browse pages

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 06, 14, 19

## Question

Ship browse-only draft results for a Season at `/league/:slug/seasons/:year/draft` per [Grill information architecture](14-grill-information-architecture.md), against imported `draftPicks` ([Grill unified history data model](06-grill-history-data-model.md) — no draft analytics in v1). Link from the Season chapter; respect archive visibility ([Grill public vs private League browse access](13-grill-league-visibility-browse.md)).

## Checklist

- [x] Public query: draft picks for a Season (pick order, team/Owner, player fields already imported)
- [x] Route `/league/:slug/seasons/:year/draft` with archive chrome + empty state when no picks
- [x] Link from Season chapter (and Matchup/season nav where natural)
- [x] Visual fit with season-chapter editorial tone; no draft analytics boards
- [x] Smoke NFL (2015–2021) and Sleeper seasons that have picks

## Answer

Shipped browse-only draft results:

- `leagues.listSeasonDraftPicks` — archive-gated (`full` / `gated` / `null`); picks ordered by `pickOverall` via `by_season_and_overall`, joined to Team/Owner
- Route `/league/$leagueSlug/seasons/$year/draft` + `DraftBoardView` (editorial list; empty copy when no picks)
- Season chapter **Draft →** link; Matchup detail secondary **Draft** nav link
- Smoke on WYML: NFL 2015=120 / 2021=266 picks; Sleeper 2022=252 / 2025=210; 2026 pre_draft=0 (empty state)

No draft analytics boards. `pnpm run typecheck:all` green.
