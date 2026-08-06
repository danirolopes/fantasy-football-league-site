# Obtain ESPN auth cookies for league 143823

Part of: [Add ESPN as a first-class Provider (import)](../map.md)

Type: task
Status: resolved

## Question

Capture working ESPN auth cookies locally (gitignored) so research and import can read private league `143823` — without putting secrets in git, Convex, or chat.

## Checklist (HITL)

- [x] Sign in to ESPN in a browser where you can see league `143823`
- [x] Copy `SWID` and `espn_s2` cookie values (Application → Cookies for `espn.com` / fantasy host)
- [x] Put them in a gitignored local file or shell env (suggested names: `ESPN_SWID`, `ESPN_S2` — confirm in Answer)
- [x] Verify a manual curl to the league returns 200 (not 401), e.g. season settings for a year you know exists
- [x] Record in Answer: env var names, file path if any, and which season years the UI shows for `143823` (no cookie values in the ticket)

## Answer

- **Env vars:** `ESPN_SWID`, `ESPN_S2` (cookie names `SWID` / `espn_s2`)
- **File:** `.env.local` (gitignored) — do not commit; do not put in Convex env
- **Verify:** `mSettings` curl with those cookies returns **HTTP 200** for league `143823`
- **Years reachable via API (same league id):** **2018–2025** (2015–2017 → 404). Teams empty on `mSettings`-only responses is expected; research will pull team/matchup views.
