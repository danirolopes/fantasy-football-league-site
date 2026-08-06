# Add ESPN as a first-class Provider (import)

Label: `wayfinder:map`

## Destination

ESPN is a first-class Provider with **history import only**. A runtime-configurable importer (`--slug` + ESPN league id + auth cookies; defaults **`esportes-americanos`** + **`143823`**) backfills Seasons into an existing League (no League bootstrap). Any year that already has a Season **fails the whole import**. Done when complete ESPN years **2018–2023** for `143823` are imported into `esportes-americanos`, optional `espnExternalLeagueId` is persisted after a successful import, the same script works for other League/ESPN pairs, and archive/analytics treat `espn` like other Providers. No weekly ESPN sync.

## Notes

- **Execution is in scope** for this map (destination is working import + archive surface, not only a spec).
- Domain: read/update root [`CONTEXT.md`](../../CONTEXT.md) — extend **Provider** to include ESPN. Skills: grilling, domain-modeling, research; mirror Sleeper import patterns in `script/import-wyml-sleeper.mjs` + `convex/lib/sleeperImport.ts`.
- **Standing preferences:**
  - First target: **`esportes-americanos`** + ESPN id **`143823`** (CLI defaults); League must already exist.
  - Import years: complete only (**2018–2023** for this id; skip undrafted/incomplete shells).
  - History import only — no ESPN cron / sync status fields.
  - Overlap: if any ESPN year already has a Season on the target League, **fail the whole import** (no skip, no overwrite).
  - Auth: operator supplies SWID + `espn_s2` via local env/flags (`ESPN_SWID` / `ESPN_S2`); **never** store cookies in Convex or commit them.
  - Persist optional `espnExternalLeagueId` on the League after successful import; **no** Settings UI to edit it in this destination.
  - Import bar ≈ Sleeper: Teams (records/placement), Matchups, Draft picks; Owners via ESPN member ids as new Owners + `espn` OwnerProviderRefs (Admin merge later); lineups if cheap; logos downloaded into Convex storage.
  - Provider literal: `espn` (alongside `nfl_fantasy` | `sleeper`).
- **API facts** (from research): base `lm-api-reads.fantasy.espn.com`; same league id × year path; complete = `drafted` + decided matchups; Owner = member GUID; draft join on `teamId`. Write-up: [research/espn-api.md](research/espn-api.md).

## Decisions so far

<!-- the index — one line per closed ticket -->

- [Obtain ESPN auth cookies for league 143823](issues/01-task-espn-auth-cookies.md) — Cookies in gitignored `.env.local` as `ESPN_SWID` + `ESPN_S2`; API returns 200 for league `143823` years **2018–2025** (2015–2017 404).
- [Research ESPN Fantasy API for history import](issues/02-research-espn-api.md) — Cookie-auth `lm-api-reads` API; complete `143823` years **2018–2023**; Owner = member GUID. Write-up: [research/espn-api.md](research/espn-api.md).
- [Grill WYML ESPN destination after zero gap years](issues/05-grill-wyml-espn-destination.md) — Acceptance target is **`esportes-americanos`** + `143823` years **2018–2023**; CLI defaults follow; fail-on-overlap unchanged; not WYML.
- [Ship ESPN Provider schema and import pipeline](issues/03-task-espn-provider-import.md) — `espn` Provider + CLI import; **2018–2023** into `esportes-americanos`; pointer `143823`; summary [esportes-americanos-espn-import-summary.json](esportes-americanos-espn-import-summary.json).

## Not yet specified

<!-- empty — CLI flags shipped with the import task -->

## Out of scope

- Weekly ESPN sync / stale badges / scheduled refresh
- League Settings UI to edit ESPN league id
- Storing ESPN cookies or secrets on the League / in Convex env for the app
- Auto-matching ESPN Owners to NFL/Sleeper Owners by name or id
- Self-serve League creation / importer League bootstrap
- Live in-week ESPN scoreboard
- Replacing existing Seasons with ESPN data for overlapping years
- Pre-2018 ESPN history for `143823` (API 404; not required for destination)
- Using Watch Your Mouth as the ESPN import acceptance League
