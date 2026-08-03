# Grill unified history data model

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 01

## Question

What Convex document model and invariants cover League, Season, Owner, Team, Matchup, Claim, and Provider refs so NFL Fantasy JSON and Sleeper payloads can both land cleanly and support the agreed analytics — including what is imported in v1 vs deferred (e.g. draft)?

## Answer

Unified Convex history model (document shape + invariants):

| Entity | Role / invariants |
| --- | --- |
| **League** | Org/tenant; visibility; optional active Sleeper sync pointer (`externalLeagueId` + sync meta). NFL Fantasy has no live connection — JSON import only. |
| **Season** | Exactly one per League per year; sourced from exactly one Provider + `externalSeasonId` (Sleeper season `league_id` or NFL Fantasy year key). NFL Fantasy and Sleeper years never share a year in this League. |
| **Owner** | Durable person identity per League (career). |
| **OwnerProviderRef** | `(ownerId, provider, externalId)` — import creates Owner + ref; cross-Provider sameness only via explicit link (merge refs). Never auto-match by name/id. |
| **Team** | One per Owner per Season; name, logo, Provider `externalTeamId`; **regular + final standings/placement fields live on Team** (snapshots from import/sync). |
| **Matchup** | Week (or playoff) contest between two Teams; scores + phase/bracket meta. No nested lineups. |
| **LineupSlot** | Fully flat: one doc per player appearance (`matchupId`, `teamId`, slot, player id/name/pos, points, starter\|bench). |
| **DraftPick** | Fully flat: browseable in v1; **no draft analytics** in v1. |
| **Claim** | `leagueId` + `memberId` + `ownerId`; unique `(leagueId, memberId)` and unique `(leagueId, ownerId)`. |

**v1 import surface:** Owners + OwnerProviderRefs, Teams (with results), Matchups, LineupSlots, DraftPicks. No separate Player catalog — player fields denormalized on slots/picks. Career analytics aggregate Owner ← Teams/Matchups; H2H/week detail from Matchups + LineupSlots.

**Follow-ups left to other tickets:** Owner link + Claim migration workflow → [Grill Owner linking and Claim migration for Watch Your Mouth](07-grill-owner-claim-migration.md). NFL logo CDN → local asset extraction → [Extract NFL Fantasy team logos for self-hosting](09-task-extract-nfl-fantasy-logos.md).
