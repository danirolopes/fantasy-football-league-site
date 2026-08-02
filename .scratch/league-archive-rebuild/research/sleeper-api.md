# Research: Sleeper public API for history import and weekly sync

Question: What can Sleeper’s public API reliably give us for (a) importing past seasons for a league id and (b) a weekly refresh of the current season — endpoints, auth requirements, rate limits, data shape for rosters/matchups/standings/playoffs, and gaps we must work around for analytics (all-time standings, championships, head-to-head, points leaders, season comparisons, per-Owner career pages)?

Primary sources:

- Official docs: [https://docs.sleeper.app/](https://docs.sleeper.app/) (read 2026-08-02)
- Live read-only HTTP verification against `https://api.sleeper.app/v1/...` using the docs sample league `289646328504385536` (2018) and its `previous_league_id` `198946952535085056` (2017)

Domain mapping (see [`CONTEXT.md`](../../../CONTEXT.md)): Sleeper is a **Provider**; each Sleeper season object maps to a **Season**; Sleeper `user_id` / roster `owner_id` is the Provider-native handle for an **Owner** (not portable to NFL Fantasy); season-scoped franchise names are **Team**; weekly H2H rows are **Matchups**.

## Verdict

Sleeper’s API is **read-only, unauthenticated, and free**. One stored **current** Sleeper `league_id` is enough to import all linked past Seasons by walking `previous_league_id`, then pull rosters, users, weekly matchups, and playoff brackets per Season. There is **no standings or all-time analytics endpoint** — we derive season standings from roster `settings`, championships from `winners_bracket`, and career/H2H/points leaders by aggregating matchups ourselves. Weekly sync is the same per-Season pulls against the current `league_id`, keyed off NFL state (`/state/nfl`). When a new Season rolls, `league_id` changes; discover the successor via a member’s `/user/{user_id}/leagues/nfl/{season}` where `previous_league_id` equals the completed Season’s id.

## Auth and rate limits

| Claim | Source |
| ----- | ------ |
| Read-only HTTP API; free to use | [docs.sleeper.app](https://docs.sleeper.app/) Introduction |
| **No API token**; cannot modify data | Same: “No API Token is necessary… We do not perform authentication as our API is read-only” |
| Stay under **~1000 calls/minute** or risk IP block | Same: “stay under 1000 API calls per minute, otherwise, you risk being IP-blocked” |
| HTTP **429** = Too Many Requests | Same: Errors table |
| Other errors: 400, 404, 500, 503 | Same: Errors table |

Implication for us: server-side sync with polite pacing is fine; no OAuth/secrets for Provider reads. Cache the NFL players map (see below).

## Endpoint catalog (league-relevant)

Base: `https://api.sleeper.app/v1`

### League / Season identity

| Method | Path | Role |
| ------ | ---- | ---- |
| GET | `/league/<league_id>` | Season metadata: `season`, `status` (`pre_draft` \| `drafting` \| `in_season` \| `complete`), `settings`, `scoring_settings`, `roster_positions`, `draft_id`, **`previous_league_id`**, `name`, `avatar` |
| GET | `/user/<user_id>/leagues/nfl/<season>` | All leagues for a user in a sport season — used to **discover successor** Season after roll |
| GET | `/state/nfl` | Current NFL/`league_season` week context for sync scheduling |

Sources: [Leagues](https://docs.sleeper.app/) and [Get NFL state](https://docs.sleeper.app/) sections; live `/state/nfl` returned fields including `week`, `season`, `season_type`, `league_season`, `previous_season`, `display_week`, `season_start_date`.

### Rosters, users (Owners / Teams)

| Method | Path | Role |
| ------ | ---- | ---- |
| GET | `/league/<league_id>/rosters` | All Teams: `roster_id`, `owner_id` (Sleeper user), `players`/`starters`/`reserve`, **`settings`** (wins/losses/ties/fpts…) |
| GET | `/league/<league_id>/users` | Members: `user_id`, `display_name`, `avatar`, `metadata.team_name`, `is_owner` (commissioner flag) |

### Matchups

| Method | Path | Role |
| ------ | ---- | ---- |
| GET | `/league/<league_id>/matchups/<week>` | One row per roster that week; pair rows sharing `matchup_id` |

Docs sample fields: `starters`, `players`, `roster_id`, `matchup_id`, `points`, `custom_points`.  
Live response also includes `starters_points` (array aligned with starters) and `players_points` (map player_id → points) — useful for weekly detail, not required for season totals.

### Playoffs

| Method | Path | Role |
| ------ | ---- | ---- |
| GET | `/league/<league_id>/winners_bracket` | Championship bracket |
| GET | `/league/<league_id>/losers_bracket` | Consolation / toilet bowl |

Docs describe bracket rows with `r` (round), `m` (match id), `t1`/`t2` (roster_id or progression), `w`/`l` (winner/loser roster_id), `t1_from`/`t2_from`, and placement via `p` (e.g. `p: 1` championship, `p: 3` third place). Docs claim coverage for **4, 6, and 8 team playoffs**.

**Doc typo:** the “HTTP Request” line under playoffs shows `/loses_bracket`; the curl examples and live API use **`/losers_bracket`** (verified: `/losers_bracket` → 200, `/loses_bracket` → 404).

### Drafts / transactions (secondary for v1 analytics bar)

| Method | Path | Notes |
| ------ | ---- | ----- |
| GET | `/league/<league_id>/drafts` | Drafts for the Season |
| GET | `/draft/<draft_id>` | Draft metadata + `draft_order` / `slot_to_roster_id` |
| GET | `/draft/<draft_id>/picks` | Pick list |
| GET | `/league/<league_id>/transactions/<round>` | Waivers/trades/FA by week (`round` = week) |
| GET | `/league/<league_id>/traded_picks` | Traded/future picks |

Not required for the locked analytics bar, but available if draft import becomes first-class later.

### Players (global)

| Method | Path | Notes |
| ------ | ---- | ----- |
| GET | `/players/nfl` | Full player id map (~5MB). Docs: **save server-side; do not call more than once per day** |
| GET | `/players/nfl?position=&active=` | Filtered subset |
| GET | `/players/nfl/trending/{add\|drop}` | Trending adds/drops (not needed for archive) |

### Avatars

`https://sleepercdn.com/avatars/<avatar_id>` and `/avatars/thumbs/<avatar_id>` — [docs](https://docs.sleeper.app/).

## (a) Importing past Seasons from a league id

Sleeper issues a **new `league_id` per Season**. Continuity is the `previous_league_id` pointer on the league object ([Get a specific league](https://docs.sleeper.app/)).

Verified chain (docs sample):

1. `289646328504385536` → season `2018`, `previous_league_id` = `198946952535085056`
2. `198946952535085056` → season `2017`, `previous_league_id` = `null` (end of chain)

**Import algorithm:**

1. Start from the provisioned current (or any known) `league_id`.
2. While id is non-null: fetch league → users → rosters → winners/losers brackets → matchups for weeks in range → (optional) drafts/transactions; then set id = `previous_league_id`.
3. Persist each Sleeper `league_id` as the Provider Season key (do not assume one id spans years).

**Week range for matchups:** use league `settings` — live objects exposed `start_week`, `playoff_week_start`, `last_scored_leg`, `leg`. Fetch weeks from `start_week` (or 1) through `last_scored_leg` (or a safe upper bound). Empty weeks return `[]` (verified week 99 → empty array), so over-fetch is safe but wasteful against the 1000/min budget.

**Successor discovery (Season roll):** there is no `next_league_id` in the docs. After a Season completes, find the new id by querying a known member:

`GET /user/<user_id>/leagues/nfl/<new_season>` and select the league whose `previous_league_id` equals the finished Season’s `league_id` (verified for the sample 2017→2018 transition).

## (b) Weekly refresh of the current Season

1. `GET /state/nfl` → `league_season`, `week` / `display_week` / `leg`, `season_type`.
2. Confirm stored `league_id` still matches that Season (`GET /league/<id>` → `season` / `status`); if the Season rolled, run successor discovery and update the stored id.
3. Refresh: league metadata, users, rosters, matchups for relevant weeks (at least current `display_week` / `leg`, optionally backfill unscored deltas), and brackets once `playoff_week_start` is reached or status is `complete`.
4. Stay well under 1000 req/min; a single League weekly job is a few dozen calls.

Live in-week second-by-second scoreboard is **out of scope** for the product; this API is adequate for post-week / weekly archive sync, not a live ticker.

## Data shapes that matter

### League (Season)

Documented fields include: `league_id`, `season` (string year), `status`, `sport`, `season_type`, `name`, `avatar`, `total_rosters`, `roster_positions`, `settings`, `scoring_settings`, `draft_id`, `previous_league_id`.

Useful `settings` (from live 2018 sample, not fully enumerated in docs): `num_teams`, `playoff_teams`, `playoff_week_start`, `playoff_type`, `last_scored_leg`, `start_week`, `leg`, waiver/trade knobs, etc.

### Roster → Team + season record

Documented roster object: `roster_id`, `owner_id`, `league_id`, `players`, `starters`, `reserve`, `settings` with at least:

- `wins`, `losses`, `ties`
- `fpts`, `fpts_decimal`, `fpts_against`, `fpts_against_decimal`

Live also showed `ppts` / `ppts_decimal` (potential points), `co_owners`, `taxi`, `keepers`.

**Standings:** there is no `/standings` endpoint. Season standings are derived by sorting rosters on `settings` (W-L-T, then points for / against per league rules). Rank order is **not** returned as an explicit field — we compute it.

### Users → Owner display + Team name

`user_id`, `display_name`, `avatar`, `metadata.team_name` (Team name for that Season), `is_owner` (commissioner). Live users may omit `username` even though docs sample includes it; join Users to Rosters on `user_id` == `owner_id`.

### Matchup

Docs: each element is one Team’s week line; same `matchup_id` = H2H opponents. Bench = `players` minus `starters`.

Live observation: **`matchup_id: null`** appears for rosters not in a paired contest that week (e.g. playoff byes / teams out). Still may have `points` for scoring.

### Playoff bracket

Championship Owner/Team: bracket entry with `p === 1` and non-null `w` (winning `roster_id`), then map `roster_id` → `owner_id` via rosters. Verified sample championship: `p:1`, `w:6` → roster 6.

## Gaps vs analytics bar

| Analytics need | What API gives | Gap / workaround |
| -------------- | -------------- | ---------------- |
| **All-time standings** | Per-Season roster `settings` only | Walk all Season `league_id`s; aggregate W-L-T / points by durable Owner key (`owner_id` / `user_id`) |
| **Championships** | `winners_bracket` with `p:1` / `w` | No career trophy list; compute per Season and sum. Bracket docs limited to 4/6/8-team playoffs — validate unusual formats |
| **Head-to-head** | Weekly `/matchups/<week>` pairs | No career H2H endpoint; rebuild matrix from all weeks × Seasons; treat `matchup_id: null` as non-H2H |
| **Points leaders** | Weekly `points` / roster `fpts` | Aggregate ourselves (season PF already on roster; weekly/career need matchup sum or stored PF) |
| **Season comparisons** | Each Season is a separate `league_id` | Normalize and compare in our DB; scoring settings can differ year to year |
| **Per-Owner career pages** | `owner_id` + `display_name` + `metadata.team_name` | **`roster_id` is not a stable career id** — owners can move slots across Seasons (verified 2017→2018 sample: several `roster_id`s changed `owner_id`). Use Sleeper `user_id`. Co-owners (`co_owners`) need a product rule. Never auto-match to NFL Fantasy Owners |

Additional gaps:

- **No official standings rank or strength-of-schedule endpoint.**
- **No bulk “all weeks” matchup endpoint** — one request per week.
- **History only as far as `previous_league_id` chain** — Seasons before Sleeper migration (e.g. NFL Fantasy years in `data/`) stay on JSON import.
- **Players map size / cadence** — cache daily; don’t hit `/players/nfl` on every sync.
- **Private leagues:** docs do not describe auth for private league access; product assumes public API readability for provisioned leagues (confirm when obtaining WYML id — see issue `04-task-wyml-sleeper-league-id.md`).

## Recommended sync surface (minimal)

For each Sleeper Season `league_id`:

1. `GET /league/{id}`
2. `GET /league/{id}/users`
3. `GET /league/{id}/rosters`
4. `GET /league/{id}/matchups/{week}` for each week in season range
5. `GET /league/{id}/winners_bracket` (+ `losers_bracket` if consolation analytics matter)
6. Optionally drafts/picks if draft is first-class later

Global: occasional `GET /state/nfl`; daily-or-less `GET /players/nfl` if we display player names.

## Sources checklist

- [Sleeper API docs](https://docs.sleeper.app/) — auth, rate guidance, all endpoints and documented JSON shapes
- Live `GET https://api.sleeper.app/v1/state/nfl` — current season/week fields
- Live `GET .../league/289646328504385536` (+ previous season) — `previous_league_id` history walk
- Live rosters/users/matchups/brackets on that league — standings fields, `matchup_id` null, `players_points`, `/losers_bracket` path, championship `p:1`
- Live `GET .../user/{owner_id}/leagues/nfl/2018` — successor Season discovery via `previous_league_id`
