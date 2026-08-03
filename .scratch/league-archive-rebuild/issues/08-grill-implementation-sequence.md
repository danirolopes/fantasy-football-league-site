# Grill implementation sequence to the working site

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 01, 03, 06

## Question

In what order do we slice the build so each step leaves a usable vertical — plate port, schema, NFL import, Sleeper import/sync, analytics surfaces, auth/Claim/interactions, i18n, polish — without boiling the ocean, while still reaching the full destination?

## Answer

Seven slices, each leaving a usable vertical:

| # | Slice | Leaves behind |
|---|-------|---------------|
| 1 | **Plate port** (per [port plan](../research/convexplate-port.md)) | Plate boots at root, `site/` deleted, `.convexplate-last-commit` written |
| 2 | **i18n + design foundation** | GT wired (PT-BR default, `en` source); design tokens: per-League palette, Oswald/Archivo Black + serif accents. Every later slice ships bilingual and on-brand from day one |
| 3 | **Schema + NFL Fantasy import + public archive** | WYML provisioned (Platform Admin); 2015–2021 history in Convex; champion-chronicle home (hero + title timeline), season pages, standings. Logo extraction ([ticket 09](09-task-extract-nfl-fantasy-logos.md)) runs in parallel so `Team.logo` is first-party at import |
| 4 | **Sleeper backfill + weekly sync** | 2022–2026 via `previous_league_id` chain; scheduled weekly re-pull live **before September 2026 kickoff** |
| 5 | **Analytics surfaces** | All-time standings, championships, H2H, points leaders, season comparisons, per-Owner career chapters |
| 6 | **Social layer** | Claim flow (per [ticket 07](07-grill-owner-claim-migration.md)), profiles, reactions on moments, comments on weeks/Matchups |
| 7 | **Polish** | Final pass to the destination bar |

Key calls from the grilling:

- **History before analytics before social** — NFL import first (no auth, validates schema on real data), Sleeper backfill completes unified history before career-spanning analytics, social layer last since reactions/comments attach to surfaces that must exist first.
- **i18n early, not late** — GT wires right after the port so every slice is built bilingual; avoids a retrofit sweep.
- **Weekly sync rides with backfill** — same fetch code + scheduler; calendar pressure (August → September kickoff) forbids deferring.
- **Visual language per slice** — design tokens land with i18n; each slice builds its pages in the final editorial language; no separate beautify pass.

Graduated from fog on resolution: weekly sync schedule + failure alerting; comment/reaction moderation rules.
