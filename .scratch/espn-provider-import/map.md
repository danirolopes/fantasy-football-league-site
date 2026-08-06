# Add ESPN as a first-class Provider (import)

Label: `wayfinder:map`

## Destination

ESPN is a first-class Provider with **history import only**. A runtime-configurable importer (`--slug` + ESPN league id + auth cookies; defaults **`esportes-americanos`** + **`143823`**) backfills Seasons into an existing League (no League bootstrap) via Convex Node actions. Cross-Provider year overlap **fails the whole import**; same-Provider ESPN years rewrite. Done when complete ESPN years **2018–2023** for `143823` are imported into `esportes-americanos`, optional `espnExternalLeagueId` is persisted after a successful import, the same script works for other League/ESPN pairs, and archive/analytics treat `espn` like other Providers. No weekly ESPN sync.

## Notes

- **Execution is in scope** for this map (destination is working import + archive surface, not only a spec).
- Domain: read/update root [`CONTEXT.md`](../../CONTEXT.md) — extend **Provider** to include ESPN. Skills: grilling, domain-modeling, research; mirror Sleeper import patterns in `script/import-wyml-sleeper.mjs` + `convex/lib/sleeperImport.ts`.
- **Standing preferences:**
  - First target: **`esportes-americanos`** + ESPN id **`143823`** (CLI defaults); League must already exist.
  - Import years: complete only (**2018–2023** for this id; skip undrafted/incomplete shells).
  - History import only — no ESPN cron / sync status fields.
  - Overlap: fail the whole import only on **cross-Provider** year collisions; same-Provider `espn` years are torn down and rewritten (needed for re-import).
  - Auth: operator supplies SWID + `espn_s2` via local env/flags (`ESPN_SWID` / `ESPN_S2`); **never** store cookies in Convex or commit them (CLI passes them as one-shot action args).
  - Persist optional `espnExternalLeagueId` on the League after successful import; **no** Settings UI to edit it in this destination.
  - Import bar ≈ Sleeper: Teams (records/placement), Matchups, Draft picks; Owners via ESPN member ids as new Owners + `espn` OwnerProviderRefs (Admin merge later); lineups if cheap; logos materialized into Convex storage when downloadable (remote URL fallback on 404/403).
  - Import runtime: Convex **Node** actions (`espnImportActions`) orchestrate ESPN HTTP + writes; CLI is a thin slug→`backfillLeague` launcher.
  - Provider literal: `espn` (alongside `nfl_fantasy` | `sleeper`).
- **API facts** (from research): base `lm-api-reads.fantasy.espn.com`; same league id × year path; complete = `drafted` + decided matchups; Owner = member GUID; draft join on `teamId`. Write-up: [research/espn-api.md](research/espn-api.md).

## Decisions so far

<!-- the index — one line per closed ticket -->

- [Obtain ESPN auth cookies for league 143823](issues/01-task-espn-auth-cookies.md) — Cookies in gitignored `.env.local` as `ESPN_SWID` + `ESPN_S2`; API returns 200 for league `143823` years **2018–2025** (2015–2017 404).
- [Research ESPN Fantasy API for history import](issues/02-research-espn-api.md) — Cookie-auth `lm-api-reads` API; complete `143823` years **2018–2023**; Owner = member GUID. Write-up: [research/espn-api.md](research/espn-api.md).
- [Grill WYML ESPN destination after zero gap years](issues/05-grill-wyml-espn-destination.md) — Acceptance target is **`esportes-americanos`** + `143823` years **2018–2023**; CLI defaults follow; fail-on-overlap unchanged; not WYML.
- [Ship ESPN Provider schema and import pipeline](issues/03-task-espn-provider-import.md) — `espn` Provider + CLI import; **2018–2023** into `esportes-americanos`; pointer `143823`; summary [esportes-americanos-espn-import-summary.json](esportes-americanos-espn-import-summary.json).
- [Speed up ESPN history import inside Convex](issues/06-task-espn-import-perf.md) — Node-runtime `backfillLeague` + thin CLI; same counts; local re-import **~115s** (was ~7+ min).
- [Surface ESPN in archive and analytics UI](issues/04-task-espn-archive-ui.md) — `espn` in era labels, season chips, analytics filter + validators; shipped with import commit, verified clean.

## Not yet specified

<!-- empty — destination reached; no open tickets -->

## Out of scope

- Weekly ESPN sync / stale badges / scheduled refresh
- League Settings UI to edit ESPN league id
- Storing ESPN cookies or secrets on the League / in Convex env for the app
- Auto-matching ESPN Owners to NFL/Sleeper Owners by name or id
- Self-serve League creation / importer League bootstrap
- Live in-week ESPN scoreboard
- Replacing existing Seasons from a **different** Provider for overlapping years (same-Provider ESPN rewrite is allowed)
- Pre-2018 ESPN history for `143823` (API 404; not required for destination)
- Using Watch Your Mouth as the ESPN import acceptance League
