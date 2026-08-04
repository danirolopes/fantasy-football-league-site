# Grill information architecture

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 05, 13

## Question

With champion-chronicle visuals ([ticket 05](05-prototype-archive-visual-direction.md)) and a public League directory + browse matrix ([ticket 13](13-grill-league-visibility-browse.md)): what is the v1 information architecture — site root vs League home, where the directory sits, nav between season / career / analytics / Matchup / draft, and how a signed-in Member’s multi-League membership appears in chrome?

## Answer

**Root `/`**
- Product home: brand + short pitch + public League directory (directory is a section here, not its own primary route).
- Signed-in Member with ≥1 membership: auto-redirect to a League home — **last-visited**, else **oldest membership**. Applies for 1 or 2+ Leagues.
- `/?directory=1` skips that redirect (used from the League switcher’s “Browse public Leagues”).
- Signed-out (and signed-in with zero memberships): stay on product home.

**League routes** — `/league/:leagueSlug`
- Primary nav: **Home · Seasons · Owners · Analytics**.
- **Home** (`/league/:slug`): champion-chronicle (hero + title timeline) + Owner wall of **current-Season Owners only**. No year-rail on home.
- **Seasons** (`/league/:slug/seasons` → `/seasons/:year`): year-rail lives here; Season chapter has standings, weeks → Matchups, draft link.
  - Matchup: `/league/:slug/seasons/:year/matchups/:matchupId`
  - Draft: `/league/:slug/seasons/:year/draft`
  - Team (Owner × Season dossier): `/league/:slug/seasons/:year/teams/:ownerId` — campaign stats, chronological Matchups, that Team’s draft picks; Owner-scoped year-rail; entry from career year rows, standings, Champion/RU/Last, Matchup participants.
- **Owners** (`/league/:slug/owners` → `/owners/:ownerId`): full Owner wall; Claimed “mine” highlighted; career chapters (year → Team page).
- **Analytics** (`/league/:slug/analytics`): hub categorized into standalone pages:
  - **League records** — all-time standings; placement-points leaderboard (F1 scale); top-10 lowest-scoring games; top-10 highest-scoring games; top-10 largest blowouts; top-10 thinnest margins
  - **Season records** — best campaigns; worst campaigns; most lucky; most unlucky
  - **Rivalry records** — head-to-head only
  - No championships analytics page (titles remain on home timeline / standings story); no trade/transaction boards in v1.
  - Metric formulas: [Grill analytics metric definitions](17-grill-analytics-metric-definitions.md) / [`docs/adr/0006-analytics-metric-definitions.md`](../../../docs/adr/0006-analytics-metric-definitions.md).
- **Settings** (League Admin / Platform Admin): `/league/:slug/settings` — secondary chrome, not primary archive nav.
- **League switcher** in League chrome: Your Leagues (switch → that League home, updates last-visited) + Browse public Leagues → `/?directory=1`.
- **Claim**: when a Member opens a League they belong to with **no Claim**, prompt Claim there — **not** in the account menu.

**Product-level**
- Invite redeem: `/invite/:token` → join → League home.
- Platform Admin provision: `/admin`.
- Account menu: Sign in / Sign out (+ locale if parked there); no Claim entry.

ADR: [`docs/adr/0003-information-architecture.md`](../../../docs/adr/0003-information-architecture.md).
