# Obtain Watch Your Mouth Sleeper league id

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved

## Question

Record the Sleeper league id for Watch Your Mouth (and any notes on which seasons exist there) so Provider connection and import/sync work can proceed for the first League.

## Checklist (HITL)

- [x] Find the league in the Sleeper app/web
- [x] Copy the numeric/string league id
- [x] Note season years present on Sleeper
- [x] Paste id + notes into the Answer on this ticket

## Answer

**Current Sleeper `league_id` (store on League):** `1317214286652657664`

Verified via `GET https://api.sleeper.app/v1/league/1317214286652657664`:
- **name:** Watch Your Mouth League
- **sport:** nfl
- **season:** 2026 (`pre_draft`)
- **total_rosters:** 14

Walking `previous_league_id` yields **5 linked Seasons** (newest → oldest):

| Season | Status | league_id |
| --- | --- | --- |
| 2026 | pre_draft | `1317214286652657664` |
| 2025 | complete | `1187407805244235776` |
| 2024 | complete | `1073323035295436800` |
| 2023 | complete | `916706282386784256` |
| 2022 | complete | `867530973087174656` (chain end; `previous_league_id` null) |

Sleeper coverage starts at **2022**; earlier years remain NFL Fantasy JSON under `data/WatchYourMouthLeague/`.
