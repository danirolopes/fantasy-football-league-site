# Research Sleeper API for history and weekly sync

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: research
Status: resolved

## Question

What can Sleeper’s public API reliably give us for (a) importing past seasons for a league id and (b) a weekly refresh of the current season — endpoints, auth requirements, rate limits, data shape for rosters/matchups/standings/playoffs, and gaps we must work around for our analytics bar?

## Answer

Sleeper’s public API is read-only and unauthenticated (~1000 req/min). One current `league_id` unlocks past Seasons via `previous_league_id`; weekly sync re-pulls league/users/rosters/matchups/brackets (plus `/state/nfl`). No standings or career endpoints — derive records from roster `settings`, championships from `winners_bracket`, and H2H/points/career from aggregated matchups keyed by Sleeper `user_id` (not `roster_id`).

Full write-up: [research/sleeper-api.md](../research/sleeper-api.md)
