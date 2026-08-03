# Grill analytics metric definitions

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 14

## Question

Given the v1 analytics sitemap from [Grill information architecture](14-grill-information-architecture.md) (League / Season / Rivalry record pages): what are the precise definitions, ranking rules, and data prerequisites for each metric — especially “campaign,” “lucky/unlucky,” trade/transaction counts across NFL Fantasy vs Sleeper, and the top-10 game/margin boards — so analytics slices can ship without inventing formulas?

## Answer

**Shared rules**
- Matchup universe: completed regular + playoff H2H; incomplete/null scores excluded.
- Win% = `(W + 0.5T) / GP` (campaigns, all-time, H2H).
- **Campaign** = one Owner’s Team in one Season (UI label; domain term stays Season). Includes playoffs.

**Season records**
- Best / worst campaign: rank by total win%; tie → points for (higher better for best, lower for worst).
- Lucky / unlucky: actual wins − weekly expected wins; expected win for a week = share of Teams outscored by points that week; same Matchup set as campaigns.

**League records**
- All-time standings (by Owner): W-L-T, win%, PF/PA, seasons played; sort win% → wins → PF.
- Placement points (by Owner, career): final place → F1 **25-18-15-12-10-8-6-4-2-1** (else 0); sum across Seasons; award only when final placement is set; ties → championships → 2nds → …
- Top-10 highest / lowest scoring: one row per Team-side of a completed Matchup.
- Top-10 largest blowouts / thinnest margins: one row per Matchup; `|score diff|`; ties excluded from margin board.

**Rivalry records**
- Head-to-head only: Owner-pair career W-L-T, win%, PF/PA; sort by games played, then series win%.

**Out of v1**
- Most trades, most transactions, most trades with (NFL JSON has only per-Owner totals, no counterparties; no transaction import required for v1 analytics).

**Data prerequisites:** Matchup scores; Team final placement for placement points; full weekly Team scores in a Season for luck.

ADR: [`docs/adr/0006-analytics-metric-definitions.md`](../../../docs/adr/0006-analytics-metric-definitions.md). Sitemap amendment also recorded on [Grill information architecture](14-grill-information-architecture.md).
