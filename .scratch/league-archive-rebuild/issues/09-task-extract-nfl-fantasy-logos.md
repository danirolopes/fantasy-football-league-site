# Extract NFL Fantasy team logos for self-hosting

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by:

## Question

Build a script that downloads team logo images referenced in the NFL Fantasy archive (`owners.json` `teamLogo` URLs under `data/WatchYourMouthLeague/`) and stores them for serving from our infra (instead of hotlinking the NFL CDN), so Team.logo fields can point at first-party assets after import.

## Answer

Done. `scripts/extract-nfl-fantasy-logos.mjs` (zero-dep Node ≥18; run `node scripts/extract-nfl-fantasy-logos.mjs [leagueDir]`) walks every `data/<League>/<year>/owners.json`, collects unique `teamLogo` URLs, downloads them to `data/<League>/assets/logos/`, and writes `assets/logos/manifest.json` mapping each original URL → `{ file, refs }` (`refs` = `year/ownerId` list). Idempotent — re-runs skip files already on disk and regenerate the manifest, so future seasons just extend it.

Facts the NFL-import slice must know:

- **34 unique URLs** across WYML 2015–2021; **16 fetched** (all `static.www.nfl.com` avatars, 240×240 PNG, incl. the `DEF.png` default used by 17 team-seasons).
- **17 owner-uploaded custom logos are permanently lost**: `image.fantasy.nfl.com` no longer resolves in DNS (host decommissioned), and the Wayback Machine has no snapshots (checked availability + CDX wildcard). Manifest records these as `{ "file": null, "error": "fetch failed", refs }`.
- **1 static avatar (`MISC13.png`) 404s** on the live CDN — also `file: null` in the manifest.
- **Import rule:** `file: null` → Team.logo falls back to initials or the local `DEF.png` (now first-party). Sleeper-era logos are unaffected (different pipeline, live API).
