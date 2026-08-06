# Speed up ESPN history import inside Convex

Part of: [Add ESPN as a first-class Provider (import)](../map.md)

Type: task
Status: resolved
Blocked by: 03
Assignee: agent

## Question

The Node CLI workaround (fetch in Node, hundreds of `npx convex run` mutation calls) made import correct but slow (~7+ min for 6 years) after Convex default-runtime actions OOMed at 64MB. How do we restore Convex-orchestrated ESPN HTTP + writes so import stays feature-equivalent (teams/matchups/lineups/draft/names/logos/pointer/overlap gate) while fitting memory limits and finishing much faster?

## Answer

Restored Convex-orchestrated import without changing imported data shape:

1. **`"use node"` on `espnImportActions`** — Node actions get **512 MiB** (vs 64 MiB default isolate), enough for year-at-a-time season + week streaming.
2. **Thin CLI** — `script/import-espn.mjs` only resolves the League slug and runs `espnImportActions:backfillLeague` once (cookies as action args; argv/errors redacted). Removed unused `script/espn-fetch.mjs`.
3. **Memory hygiene** — plan uses light completeness fetches (`mDraftDetail` + `mMatchupScore`); year discovery via newest `mSettings` + `status.previousSeasons`; `importYear` drops full-season schedule before week streaming; one matchup mutation per week; child `runAction` per year for fresh isolates.
4. **Feature parity with prior CLI** — lineup name harvest + kona for remaining draft ids; logo materialization into Convex storage; same-provider rewrite + cross-Provider fail-on-overlap; pointer set on success.

**Verified** local re-import `esportes-americanos` / `143823` **2018–2023**: same matchup/lineup/draft counts as [esportes-americanos-espn-import-summary.json](../esportes-americanos-espn-import-summary.json); **elapsed ≈ 115s** (was ~7+ min).
