# Grill weekly sync schedule and failure alerting

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by:

## Question

Now that weekly Sleeper sync rides with the backfill slice ([ticket 08](08-grill-implementation-sequence.md)): which weekday/time does the weekly re-pull run (NFL week cadence — after Monday Night Football? Tuesday morning?), and how do sync failures surface (Convex logs only, email/alert to Platform Admin, visible stale-data badge on the League)?

## Answer

- **Schedule:** one weekly re-pull every **Tuesday ~6am ET**, running **year-round** — no season-boundary logic; off-season runs are cheap no-ops that still catch draft/roster moves.
- **Retries:** on failure, up to **5 automatic retries at 1-hour intervals**; if all are exhausted the next attempt is the following Tuesday (or a manual trigger).
- **Failure surfacing:** **Convex logs + a stale-data badge on the League.** The badge always shows "data as of \<date\>" and flips to a single **amber** state when the last successful sync is more than **8 days** old. No email alerting and no admin sync-history page in v1.
- **Manual trigger:** **Platform Admin** (any League) and **League Admin** (their own League) can trigger a sync on demand — for backfill and outage recovery.
- **Implementation notes:** each League syncs independently so one League's failure never blocks another's; failure state is recorded per League on its sync pointer; the Convex cron is UTC-based with the ET conversion handled at the scheduler (DST-safe); the manual trigger reuses the same sync code as the scheduled run.
