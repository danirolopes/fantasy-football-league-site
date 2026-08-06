# Grill WYML ESPN destination after zero gap years

Part of: [Add ESPN as a first-class Provider (import)](../map.md)

Type: grilling
Status: resolved
Blocked by: 02
Assignee: danirolopes

## Question

Research found ESPN league `143823` has complete seasons only for **2018–2023**, and every one of those years already exists on Watch Your Mouth (NFL Fantasy 2015–2021, Sleeper 2022–2026). Under the locked fail-on-overlap rule, **there are zero ESPN years to import into WYML**.

What is this map’s destination now?

Options to pressure-test (not exhaustive):

1. **Keep fail-on-overlap; drop WYML as the success criterion** — ship `espn` Provider + importer proven against another League / fixture; WYML defaults stay in the CLI but “done” does not require importing `143823` into WYML.
2. **Change overlap policy** (skip overlapping years, or import only non-overlapping years) so a WYML run can succeed with an empty year set or a subset — and redefine what “successful import” means when the set is empty.
3. **Redraw destination away from WYML `143823`** — pick a different ESPN league id (or League) that has real gaps, and make that the acceptance target.
4. **Accept replace/backfill for some years** (e.g. prefer ESPN over NFL for 2018–2021) — currently ruled out by map preferences; only reopen if we consciously change that.

Resolve with: the updated destination wording (and any standing-preference changes), so [Ship ESPN Provider schema and import pipeline](03-task-espn-provider-import.md) and [Surface ESPN in archive and analytics UI](04-task-espn-archive-ui.md) can be rewritten against a reachable “done.”

Evidence: [research/espn-api.md](../research/espn-api.md); [Research ESPN Fantasy API for history import](02-research-espn-api.md).

## Answer

**Different Fantasy HoF League, same ESPN id** — not WYML.

- Acceptance League slug: **`esportes-americanos`** (already provisioned; importer does not bootstrap).
- ESPN league id: **`143823`** (unchanged).
- CLI defaults: `--slug esportes-americanos` + `--espn-league-id 143823`.
- Done when complete ESPN years **2018–2023** are imported into that League (research completeness gate: `drafted` + decided matchups; skip shells).
- Fail-on-overlap unchanged; replace/overwrite still out of scope.
- Same script remains usable for other League/ESPN pairs via runtime flags.
