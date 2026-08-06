# Research: ESPN Fantasy football API for history import

Question: With cookies from the resolved ticket [Obtain ESPN auth cookies for league 143823](../issues/01-task-espn-auth-cookies.md), what can ESPN’s Fantasy football API reliably give us for importing past Seasons for league id `143823` into an existing Fantasy HoF League — base URLs, required cookie/header auth, how to discover which years exist, endpoints/views for teams/standings/matchups/draft/lineups, rate limits or fragility, logo URLs, and the Owner-stable external id (member id) — mapped to our domain (Season / Team / Matchup / Owner / DraftPick) and gaps vs the Sleeper import bar?

Primary sources:

- **No official ESPN Fantasy API public docs** found (undocumented v3 HTTP API used by ESPN’s own web client). Community primary write-ups used only as host/view pointers, then **re-verified live**:
  - [Steven Morse — ESPN Fantasy API v3](https://stmorse.github.io/journal/espn-fantasy-v3.html) (base URL migration to `lm-api-reads`, cookies, views)
  - [ffscrapr ESPN endpoint notes](https://ffscrapr.ffverse.com/articles/espn_getendpoint.html) (`lm-api-reads` season + `leagueHistory` patterns)
- Live authenticated HTTP verification against league `143823` on `https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/...` (2026-08-06), using local env cookies `ESPN_SWID` / `ESPN_S2` (values never recorded here)
- Live unauthenticated Sleeper chain for WYML id `1317214286652657664` ([Sleeper docs](https://docs.sleeper.app/) + `GET /league/{id}`)
- Product baselines: [`CONTEXT.md`](../../../CONTEXT.md); Sleeper shapes in `convex/lib/sleeperImport.ts`; NFL seasons in [`.scratch/league-archive-rebuild/wyml-import-summary.json`](../../league-archive-rebuild/wyml-import-summary.json); Sleeper years in [`.scratch/league-archive-rebuild/wyml-sleeper-import-summary.json`](../../league-archive-rebuild/wyml-sleeper-import-summary.json)

Domain mapping (see [`CONTEXT.md`](../../../CONTEXT.md)): ESPN is a candidate **Provider** (`espn`). One ESPN `seasonId` (year) under a fixed league id maps to a **Season**. ESPN `members[].id` / team `primaryOwner` is the Provider-native handle for an **Owner** (not portable to Sleeper/NFL). Season-scoped franchise `teams[].name` + logo is **Team**. Schedule rows with `home`/`away` are **Matchup**. `draftDetail.picks` map to **DraftPick** (join via `teamId`, not draft `memberId`).

## Verdict

ESPN’s Fantasy football API is an **undocumented, cookie-authenticated, read-oriented v3 API**. For private league `143823`, the same numeric league id spans years; **2018–2025** return HTTP 200 on the current host, **2015–2017 and 2026** return 404. Completed competition data (decided matchups, real draft picks, standings ranks) exists for **2018–2023**. **2024–2025** are undrafted shells (all scores 0 / `drafted: false`) — not importable as archive Seasons.

Against the Sleeper import bar, ESPN can supply Teams (records + `rankCalculatedFinal`), Matchups (full schedule in one call), Draft picks (with `playerId`; names need a player lookup or draft-time enrichment), logos (URL strings on teams), and weekly lineups (`mMatchup` + `scoringPeriodId`, prefer `rosterForCurrentScoringPeriod`). Owner-stable id is the ESPN member GUID (`primaryOwner` / `members[].id`).

**WYML gap reality (critical):** NFL Fantasy already covers **2015–2021**; Sleeper import already covers **2022–2026**. Every completed ESPN year (**2018–2023**) **overlaps** an existing Season. Under the map rule “any overlapping year fails the whole import,” **there are currently zero ESPN years to import into WYML**. The importer remains useful for other League/ESPN pairs; WYML “done when gaps imported” needs a map/product revisit.

## Auth and rate limits / fragility

| Claim | Source |
| ----- | ------ |
| Private league without cookies → **401** | Live `GET .../seasons/2023/.../leagues/143823?view=mSettings` without `Cookie` → HTTP **401** |
| Auth = browser cookies `SWID` + `espn_s2` on the request | Live 200 with `Cookie: SWID=…; espn_s2=…`; Morse / ffscrapr agree. Env names in this repo: `ESPN_SWID`, `ESPN_S2` ([cookie ticket](../issues/01-task-espn-auth-cookies.md)) |
| Prefer host `lm-api-reads.fantasy.espn.com` | Live year sweep 200 on that host; `fantasy.espn.com` same path → **302** (redirect) without `-L` |
| No official published rate limit | No ESPN docs. Soft smoke: **30** rapid `mSettings` calls → all **200**, no 429 |
| Host / path churn is real | Morse notes base URL moved (~Apr 2024) to `lm-api-reads`; treat host as fragile |
| Cookies expire / are account-scoped | Operational risk (HITL refresh). **Never** store cookies in Convex or git (map locked preference) |
| `x-fantasy-filter` header | Used by community for player-pool filters (`kona_player_info`); **not required** for history Teams/Matchups/Draft surface verified here |

Implication: operator-supplied cookies for a Node/CLI importer; polite pacing (Sleeper-like) even without a documented cap; expect occasional host/view drift.

## Endpoint catalog

Base (current): `https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl`

### League / Season identity

| Method | Path | Role |
| ------ | ---- | ---- |
| GET | `/seasons/{year}/segments/0/leagues/{leagueId}?view=…` | Primary season-scoped league document. Same `id` across years; `seasonId` = year |
| GET | `/leagueHistory/{leagueId}` | Array of prior season snapshots (live: **7** entries, seasons **2018–2024** for `143823`; thinner than full views) |
| GET | `/leagueHistory/{leagueId}?seasonId={year}` | Single-element array for that year (live 2018 → list length 1) |
| GET | `/seasons` | **Global** FFL season catalog (not league-specific; live list length 23) — not a league year discovery tool |

Query: repeat `view=` for multi-view merges (e.g. `view=mSettings&view=mTeam&view=mMatchupScore&view=mDraftDetail`). Optional `scoringPeriodId={n}` scopes roster/lineup blobs (required for per-week lineups).

### Views that matter

| View | Role | Live notes (`143823`) |
| ---- | ---- | --------------------- |
| `mSettings` | League name/size, schedule/roster/draft settings, status skeleton | No `teams`/`members` alone — expected |
| `mTeam` | Members, teams, records, logos, ranks | Standings via `record.overall` + `rankCalculatedFinal` |
| `mMatchup` | Full `schedule` + optional lineup blobs | Without `scoringPeriodId`, lineup sides only for default period; with it, per-week `rosterFor*` |
| `mMatchupScore` | Lighter schedule scores + `playoffTierType` | Prefer for scores/phase without lineup payload |
| `mDraftDetail` | `draftDetail.picks[]` + draft settings | `drafted` / `inProgress` / `completeDate` |
| `mRoster` | Team rosters (large) | End-of-season or `scoringPeriodId`-scoped; heavier than needed if using matchup lineups |
| `mScoreboard` | Tried live | 200 but did not populate useful `scoringPeriodId` / team entries in our probe — skip |
| `kona_player_info` | Player pool (community) | Not required if lineup/`playerPoolEntry.player.fullName` is enough; useful for draft name backfill |

Older host `https://fantasy.espn.com/apis/v3/games/ffl/...` is legacy; do not rely on it without following redirects.

## Year discovery (same league id)

Unlike Sleeper (`previous_league_id` chain + new id per year), ESPN keeps **one league id** and selects year via path `seasons/{year}/...`.

Verified discovery options for `143823`:

1. **Probe years** on `/seasons/{year}/segments/0/leagues/143823?view=mSettings` — **2018–2025 → 200**, **2015–2017 → 404**, **2026 → 404** (live).
2. **`status.previousSeasons`** on a reachable season document — e.g. 2025 lists `[2018…2024]` (live). Combine with probing the latest year for completeness.
3. **`GET /leagueHistory/143823`** — returns seasons **2018–2024** (live count 7); did **not** include 2025 in the bare history list even though `/seasons/2025/...` is 200.

Recommended algorithm: start from a configured “current” year (or walk downward from e.g. `now_year`), collect HTTP 200 years, then **filter to complete seasons** (see below). Do not assume `leagueHistory` alone is exhaustive for the newest shell year.

## Data shapes that matter

### Season

Top-level: `id` (league id), `seasonId` (year), `scoringPeriodId`, `status` (`isActive`, `currentMatchupPeriod`, `finalScoringPeriod`, `latestScoringPeriod`, `previousSeasons`), `draftDetail`, `settings`.

There is no Sleeper-like `status: complete | in_season` string. Infer completeness from evidence:

| Signal | Complete years 2018–2023 | Shell years 2024–2025 |
| ------ | ------------------------ | --------------------- |
| `draftDetail.drafted` | `true` | `false` |
| Schedule `winner` | all decided (`HOME`/`AWAY`/…) | all `UNDECIDED` |
| Scores | non-zero games | all `totalPoints` 0 |
| Real draft `playerId > 0` | hundreds | 0 |
| `isActive` | `true` (even after season) | 2024 `true`, 2025 `false` — **do not trust alone** |

### Members / Owner

`members[]`: `id` (GUID, often `{UUID}` braced), `displayName`, `firstName`, `lastName`.

`teams[].primaryOwner` and `teams[].owners[]` reference the same member GUID. **Stable Owner external id = member `id`** (normalize brace/case when joining). Verified same `primaryOwner` spanning 2018→2025 for continuing managers while Team `abbrev`/`name` change.

### Team + standings

`teams[]` (`mTeam`): `id` (int team slot — **season-stable slot, not career id**), `abbrev`, `name`, `logo` (URL string), `logoType`, `primaryOwner`, `owners`, `playoffSeed`, `rankCalculatedFinal`, `rankFinal` (often **0** — ignore), `points`, `record.overall` (`wins`, `losses`, `ties`, `pointsFor`, `pointsAgainst`, …).

**Final placement:** use `rankCalculatedFinal` (1..N verified unique for 2018 and 2023). Derive regular-season rank from record if needed (Sleeper-style), but ESPN already exposes a final rank field.

### Matchup

`schedule[]`: `id`, `matchupPeriodId` (week), `home` / `away` (`teamId`, `totalPoints`, `pointsByScoringPeriod`, …), `winner`, optional `playoffTierType` (`NONE`, `WINNERS_BRACKET`, `WINNERS_CONSOLATION_LADDER`, `LOSERS_CONSOLATION_LADDER` on `mMatchupScore`).

Phase mapping: `playoffTierType === 'NONE'` (or absent) → regular; winners bracket tiers → playoff (product may ignore consolation). Peer storage matches our Matchup model (derive winner from scores / `winner` enum).

One request returns **all weeks** (e.g. 2018: 112 games / periods 1–16; 2023: 119 games) — better than Sleeper’s per-week matchup endpoint for scores-only import.

### Lineups

- `GET ?view=mMatchup&scoringPeriodId={week}` attaches per-side:
  - `rosterForMatchupPeriod` — starter-ish blob; live 2023 week 1 had **9** entries all `lineupSlotId: 0` (poor slot fidelity)
  - `rosterForCurrentScoringPeriod` — full roster with real slots (live: QB/RB/WR/TE/FLEX/DST/K/BENCH/IR via numeric `lineupSlotId`)
- Player display often embedded: `playerPoolEntry.player.fullName`, `appliedStatTotal` for points
- Slot vocabulary from `settings.rosterSettings.lineupSlotCounts` (keys `"0"`, `"2"`, `"4"`, …). Common community map: `0` QB, `2` RB, `4` WR, `6` TE, `16` D/ST, `17` K, `20` Bench, `21` IR, `23` Flex — confirm against counts per league
- Without `scoringPeriodId`, do **not** expect full-season lineup history in one call

Cost: ~1 request per week per season for lineups (similar order to Sleeper). Scores/standings/draft do **not** need that loop.

### DraftPick

`mDraftDetail` → `draftDetail.picks[]`: `overallPickNumber`, `roundId`, `roundPickNumber`, `teamId`, `playerId`, `lineupSlotId`, `keeper`, optional `memberId`.

**Join rule:** always map pick → Team via **`teamId`**. Do **not** rely on `memberId` for Owner: live 2018 had a **single junk `memberId` on all picks** that matched no `members[]`; 2023 `memberId` matched member GUIDs. `playerId` is present; `fullName` is not on the pick — resolve via player views or accept id-only + later enrichment (Sleeper picks include `metadata`).

### Logos

`teams[].logo` is a full URL (ESPN CDN or arbitrary external image URLs). Download into Convex storage like Sleeper avatars (`logoUrl` → file). No separate ESPN avatar id scheme required.

## Confirmed year sets and WYML gaps

### ESPN `143823` (live)

| Year | HTTP | Competition usable? |
| ---- | ---- | ------------------- |
| 2015–2017 | 404 | No |
| 2018–2023 | 200 | **Yes** — drafted, all matchups decided, real picks |
| 2024–2025 | 200 | **No** — undrafted shells, zero decided games |
| 2026 | 404 | No |

### Already on WYML

| Provider | Years |
| -------- | ----- |
| NFL Fantasy (import summary) | 2015–2021 |
| Sleeper (`wyml-sleeper-import-summary.json`) | 2022–2026 |
| ESPN complete | 2018–2023 (all overlap NFL or Sleeper) |

### Importable ESPN gaps for WYML

**None**, if overlap fails the import (map preference). Operator expectation of “gaps vs NFL/Sleeper” is **not** met by live data: the league’s ESPN history that still has scores is exactly the years already archived from other Providers; post-2023 competition lives on Sleeper while ESPN seasons look abandoned.

For a **different** League whose ESPN years are missing locally, importable set = years with HTTP 200 **and** completeness signals (`drafted` + decided matchups).

## Incomplete / current season stance

**Recommendation: import only complete ESPN years** — evidence-based filter:

- `draftDetail.drafted === true`
- Schedule has decided winners (or equivalently: not all scores zero)
- Prefer `rankCalculatedFinal` populated 1..N

Do **not** import 2024/2025 shells for `143823`. Do **not** treat `status.isActive` as “in progress vs complete.” A true in-season ESPN league would show `drafted: true` with partial `UNDECIDED` weeks — still omit from history import until complete (matches history-only map; no weekly ESPN sync).

## Gaps vs Sleeper import bar

| Import need | Sleeper | ESPN | Gap / workaround |
| ----------- | ------- | ---- | ---------------- |
| Season identity | New `league_id` / year; walk `previous_league_id` | Same `leagueId` + `seasonId` year | Probe years / `previousSeasons` / `leagueHistory` |
| Season status | `pre_draft`…`complete` | Infer from draft + schedule | Custom completeness gate |
| Owners | `user_id` | `members[].id` / `primaryOwner` | New Owners + `espn` OwnerProviderRefs; no auto-match |
| Teams / records | roster `settings` W-L-T / fpts | `record.overall` + `points` | Direct map |
| Final placement | winners_bracket `p` | `rankCalculatedFinal` | Prefer ESPN field; brackets via `playoffTierType` if needed |
| Matchups | per-week endpoint | full `schedule` one call | ESPN easier for scores |
| Lineups | starters on matchup rows | `mMatchup` + `scoringPeriodId`; use `rosterForCurrentScoringPeriod` | Extra N week calls; slot id → label map |
| Draft picks | `/draft/{id}/picks` + metadata names | `mDraftDetail` picks | Join on `teamId`; resolve player names separately; ignore unreliable `memberId` |
| Logos | Sleeper CDN avatar id | `teams[].logo` URL | Fetch URL → storage (hotlink risk on random hosts) |
| Auth | None | `SWID` + `espn_s2` | Operator secrets; expiry |
| Rate limits | ~1000/min documented | Undocumented | Pace conservatively |
| WYML history gaps | Fills 2022+ | Complete years all overlap | **No WYML ESPN years under fail-on-overlap** |

## Recommended minimal fetch surface (history)

For each complete ESPN year:

1. `GET .../seasons/{year}/segments/0/leagues/{id}?view=mSettings&view=mTeam&view=mMatchupScore&view=mDraftDetail` — Season metadata, Owners, Teams/records/logos/ranks, Matchups, Draft picks
2. Optional lineups: for each `matchupPeriodId` in season range, `?view=mMatchup&scoringPeriodId={week}` — read `home`/`away.rosterForCurrentScoringPeriod.entries`
3. Optional player name backfill for draft-only ids: `kona_player_info` + `x-fantasy-filter` (only if names missing)

Year discovery once per import: probe or `leagueHistory` + completeness filter. Persist `espnExternalLeagueId` only after successful import (map). Cookies stay in local env/flags only.

## Sources checklist

- [ ] Live `lm-api-reads` year sweep 2015–2026 — 404/200 matrix for `143823`
- [ ] Live unauthenticated 401 vs cookie 200 on `mSettings`
- [ ] Live views `mTeam`, `mMatchup`, `mMatchupScore`, `mDraftDetail`, `mRoster` (+ multi-view) for 2018/2023/2024/2025
- [ ] Live `scoringPeriodId` lineup shapes (`rosterForMatchupPeriod` vs `rosterForCurrentScoringPeriod`)
- [ ] Live completeness matrix 2018–2025 (drafted / decided / real picks)
- [ ] Live `leagueHistory/143823` and `/seasons` discovery behavior
- [ ] Live Owner GUID stability across years; draft `memberId` unreliability (2018)
- [ ] Live soft rate smoke (30× 200)
- [ ] Live Sleeper WYML chain years 2022–2026
- [ ] Repo summaries: NFL 2015–2021; Sleeper imported 2022–2026
- [ ] [Morse ESPN v3 notes](https://stmorse.github.io/journal/espn-fantasy-v3.html) — host migration + cookie auth (secondary; claims re-verified)
- [ ] [ffscrapr ESPN endpoint article](https://ffscrapr.ffverse.com/articles/espn_getendpoint.html) — path patterns (secondary; claims re-verified)
- [ ] No first-party ESPN public API reference found for Fantasy v3
