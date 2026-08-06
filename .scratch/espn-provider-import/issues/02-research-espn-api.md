# Research ESPN Fantasy API for history import

Part of: [Add ESPN as a first-class Provider (import)](../map.md)

Type: research
Status: resolved
Blocked by: 01
Assignee: danirolopes

## Question

With cookies from [Obtain ESPN auth cookies for league 143823](01-task-espn-auth-cookies.md), what can ESPN’s Fantasy football API reliably give us for importing past Seasons for league id `143823` into an existing Fantasy HoF League — base URLs, required cookie/header auth, how to discover which years exist, endpoints/views for teams/standings/matchups/draft/lineups, rate limits or fragility, logo URLs, and the Owner-stable external id (member id) — mapped to our domain (Season / Team / Matchup / Owner / DraftPick) and gaps vs the Sleeper import bar?

## Answer

Full write-up: [research/espn-api.md](../research/espn-api.md) (branch `research/espn-api` @ `475d77c`).

- **Base / auth:** `https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/{year}/segments/0/leagues/{id}`; cookies `SWID` + `espn_s2` (`ESPN_SWID` / `ESPN_S2`); noauth → 401. No official public docs; host is fragile.
- **Year discovery:** same league id across years; probe `/seasons/{year}/…` + `status.previousSeasons` / `leagueHistory` (history list missed 2025 shell).
- **`143823`:** HTTP 200 for **2018–2025**; 404 for 2015–2017 and 2026. **Importable complete years: 2018–2023** (`drafted` + decided matchups). **2024–2025** undrafted zero-score shells — skip.
- **Owner-stable id:** ESPN member GUID (`members[].id` / `primaryOwner`). Team slot `teams[].id` is not career-stable. Draft: join on `teamId`; ignore draft `memberId` (junk in 2018).
- **Import surface:** `mTeam` + `mMatchupScore` + `mDraftDetail` (+ optional per-week `mMatchup&scoringPeriodId` lineups via `rosterForCurrentScoringPeriod`); logos = `teams[].logo` URLs; final rank = `rankCalculatedFinal`.
- **WYML gaps:** NFL 2015–2021 + Sleeper 2022–2026 already present → **zero** ESPN years under fail-on-overlap. Importer still useful for other League/ESPN pairs; WYML “import gaps” destination needs revisit.
