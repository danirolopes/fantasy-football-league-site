# Ship analytics surfaces on unified history

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 22, 17, 14, 21

## Question

Execute slice 5 of the implementation sequence ([ticket 08](08-grill-implementation-sequence.md)): build the categorized analytics hub and standalone record pages from [ticket 17](17-grill-analytics-metric-definitions.md) against unified NFL+Sleeper history, under `/league/:slug/analytics` per [ticket 14](14-grill-information-architecture.md), with All + optional Provider filter in switched Leagues ([ticket 21](21-grill-provider-switch-presentation.md)).

## Checklist

- [x] Analytics hub with categorized links (League / Season / Rivalry records)
- [x] League records: all-time standings, F1 placement-points, top-10 scoring/blowout/margin
- [x] Season records: best/worst/lucky/unlucky campaigns
- [x] Rivalry: H2H only
- [x] Per-Owner career chapters under Owners (metrics from ticket 17)
- [x] Switched-League optional Provider filter (All / NFL Fantasy / Sleeper); default All

## Answer

Slice 5 shipped against unified history:

- Pure metrics in `convex/lib/analyticsMetrics.ts` (ADR 0006; unit tests green)
- Public queries in `convex/analytics.ts` (archive access via `leagueArchiveAccess`)
- Hub + boards under `/league/:slug/analytics/*` (all-time, placement-points, top-scores, blowouts, margins, campaigns, rivalry)
- Owner career chapters at `/league/:slug/owners/:ownerId` with era dividers
- Optional `?provider=` filter (All default) when the League has switched Providers
