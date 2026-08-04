# Research: convexplate port into fantasy-football-league-site

Question: Using convexplate (especially `docs/updating-downstream.md` and setup docs), what is the concrete port plan into this repo — which files/layout replace `site/`, what to keep (`data/`, extractors, `CONTEXT.md`), and ordered steps to a running plate-based app without losing historical archive inputs under `data/`?

Primary sources (on disk):

- Plate root: `/Users/danirolopes/WorkProjects/convexplate`
- Plate HEAD at research time: `995e8f16ccb1bf901801b1c6d42bae620a7cadee`
- [SETUP.md](file:///Users/danirolopes/WorkProjects/convexplate/SETUP.md)
- [docs/updating-downstream.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/updating-downstream.md)
- [docs/customization.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/customization.md)
- [docs/architecture.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/architecture.md)
- [README.md](file:///Users/danirolopes/WorkProjects/convexplate/README.md)
- [AGENTS.md](file:///Users/danirolopes/WorkProjects/convexplate/AGENTS.md)
- Destination layout: repo root `site/`, `data/`, `CONTEXT.md`, `README.md`

## Verdict

This is a **first-time remix/import** of convexplate into the fantasy repo (not an incremental downstream update). Overlay the plate **app skeleton at repo root** so it replaces the Next.js `site/` app; **keep** `data/` (JSON archive + Python extractors), `CONTEXT.md`, `.scratch/`, and `LICENSE`. After the import runs (`pnpm run setup` → `pnpm run dev:all`), write `.convexplate-last-commit` so later pulls follow `docs/updating-downstream.md`.

Map preference already locked: replace Next.js `site/` with a convexplate downstream; keep `data/` as re-importable raw archive; Convex is system of record ([map.md](../map.md)).

## Current destination layout

| Path | Role today |
| ---- | ---------- |
| `site/` | Next.js 12 + Chakra SPA; `getStaticProps` / `fs.readFileSync` reads `../data/WatchYourMouthLeague/...` |
| `data/WatchYourMouthLeague/{year}/` | Historical NFL Fantasy JSON (`owners`, `regular_season`, `playoffs`, `draft`, week matchups) |
| `data/extractors/nfl_extractor.py` + `data/Pipfile*` | Offline scrape/extract tooling |
| `CONTEXT.md` | Product glossary (League ≡ Organization, Owner, Claim, Provider, …) |
| Root | No Convex, no Vite, no `.convexplate-last-commit` |

`site/` is the only consumer of `data/` today (`site/lib/util.js`, season pages). Removing `site/` does **not** delete archive inputs if `data/` stays tracked.

## Plate layout that becomes the app

From convexplate disk layout + [docs/architecture.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/architecture.md):

| Plate path | Purpose |
| ---------- | ------- |
| `client/` | Vite/React/TanStack Router UI (`client/src/routes/`, `pages/`, shadcn) |
| `convex/` | Auth, tenancy, authz, onboarding, platform admin, schema, `lib/*` |
| `script/` | `setup.mjs`, `dev-all` / emulators, seed, Vercel/CI helpers |
| `cypress/` + `cypress.config.ts` | E2E harness |
| `docs/` | Architecture, customization, environment, updating-downstream |
| Root configs | `package.json` (pnpm), `pnpm-lock.yaml`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `components.json`, `emulate.config.yaml`, `vercel.json`, `.nvmrc`, husky/oxlint/oxfmt, `AGENTS.md`, `SETUP.md`, `.env.example` |
| `public/` | Static assets at plate root (plus `client/public`) |

Do **not** copy plate `.git`, `node_modules/`, `.pnpm-store/`, `dist/`, `.convex/`, `.env.local`, `.setup-done`, or local log dirs (see plate `.gitignore`).

## Replace vs keep

### Replace / remove (after plate boots)

- Entire `site/` Next.js tree (pages, Chakra components, `site/package.json`, lockfile).
- Thin root `README.md` content can be rewritten to point at plate `SETUP.md` + product purpose (optional in the same PR as import).

### Keep unchanged (do not overwrite)

| Keep | Why (plate docs) |
| ---- | ---------------- |
| `data/**` | Product archive inputs; not part of template. Map: re-importable raw archive. Plate `.gitignore` does not ignore `data/`. |
| `data/extractors/`, `data/Pipfile*` | Offline Provider extract tooling; independent of Vite/Convex. |
| `CONTEXT.md` | Downstream glossary. [updating-downstream.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/updating-downstream.md): keep `CONTEXT.md` / product ADRs. [AGENTS.md](file:///Users/danirolopes/WorkProjects/convexplate/AGENTS.md): forks create glossary via grill-with-docs — already present. |
| `.scratch/` | Wayfinder map/tickets/research; not plate. |
| `LICENSE` | Repo license. |
| Existing `.agents/` / skills-lock if intentional | Merge carefully with plate’s `.agents/skills/` rather than blind overwrite. |

### Port from plate, then customize (not “product keep”)

Per [updating-downstream.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/updating-downstream.md) “Usually port” table and [customization.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/customization.md):

- Shared `convex/lib/*`, authz/tenancy, platform admin, form kit, setup scripts, e2e harness, template ADRs that still apply.
- After boot: rename UI copy toward League vocabulary; set `PLATFORM_ADMIN_EMAILS`; later replace todos demo with archive domain tables (`organizationId` pattern from architecture + ADR 0001).

## First import vs later updates

| Phase | Doc | Marker |
| ----- | --- | ------ |
| **Now** | First remix: [customization.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/customization.md) §1 + [SETUP.md](file:///Users/danirolopes/WorkProjects/convexplate/SETUP.md); [AGENTS.md](file:///Users/danirolopes/WorkProjects/convexplate/AGENTS.md) “First tasks on a new fork” | Marker **missing** today → create after successful import ([updating-downstream.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/updating-downstream.md) § marker rules) |
| **Later** | Incremental ports: read `.convexplate-last-commit`, `git diff <baseline>..HEAD` in plate, surgical port, rewrite marker | File must not be gitignored |

Suggested initial marker value (plate HEAD at research time):

```text
995e8f16ccb1bf901801b1c6d42bae620a7cadee
```

Re-`rev-parse` at import time if plate has moved.

## Ordered port plan (to a running plate app)

1. **Guard archive inputs**  
   Confirm `data/WatchYourMouthLeague/` and `data/extractors/` are clean/tracked. Optional: `git status` / stash only non-data noise. Do not delete or move `data/` during the overlay.

2. **Park or delete Next.js app last**  
   Prefer: import plate first, verify boot, then remove `site/` so there is no window where both app roots fight for attention. Until delete, ignore `site/` for tooling (do not `npm install` inside it).

3. **Copy plate skeleton into repo root**  
   From `/Users/danirolopes/WorkProjects/convexplate`, copy (rsync/cp) the app tree **excluding** `.git`, `node_modules`, `.pnpm-store`, `dist`, `.convex`, `.env.local`, `.setup-done`, `.e2e-stack-*`, and any local secrets.  
   Target paths at fantasy root: `client/`, `convex/`, `script/`, `cypress/`, `docs/`, `public/`, root configs listed above, plate `AGENTS.md` / `SETUP.md` / `README.md` (merge README rather than losing product one-liner if desired).

4. **Merge, don’t clobber product files**  
   - Keep existing `CONTEXT.md` (do not replace with plate’s lack of one).  
   - Merge `.gitignore`: start from plate’s, ensure `data/` is **not** ignored; keep ignoring `.env.local` / `.setup-done`.  
   - Merge `.agents/` / `skills-lock.json` intentionally (union of skills, not blind overwrite).  
   - Preserve `.scratch/`.

5. **Name the package**  
   Edit root `package.json` `name` from plate’s `saas-template` to something product-shaped (e.g. `fantasy-football-league-site`). Keep `"packageManager": "pnpm@…"` and Node engine from plate (`.nvmrc` → 22.22).

6. **Install + setup (plate quick start)**  
   Per [SETUP.md](file:///Users/danirolopes/WorkProjects/convexplate/SETUP.md) / [customization.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/customization.md) §1:

   ```bash
   pnpm install
   pnpm run setup
   pnpm run dev:all
   ```

   Success criteria from those docs: `.setup-done` exists; `.env.local` has `VITE_CONVEX_URL`; app at `http://localhost:5173` shows sign-in (not demo mode); seeded emulator users work (`platform@example.com`, etc.).

7. **Write `.convexplate-last-commit`**  
   Single-line full hash of the convexplate revision copied ([updating-downstream.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/updating-downstream.md)). Commit it with the import (do not gitignore).

8. **Smoke-check domain bridge (no archive import yet)**  
   - Confirm Platform Admin / org switcher still work (plate default).  
   - Note mapping for later work: League ≡ Organization ([CONTEXT.md](../../../CONTEXT.md)); do not rename plate tables in this boot PR unless already decided.  
   - Optionally set `PLATFORM_ADMIN_EMAILS` and align `emulate.config.yaml` ([customization.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/customization.md) §3).

9. **Remove `site/`**  
   Delete the Next.js tree once `dev:all` is verified. Archive browsing moves to Convex + plate UI in later tickets (import pipelines from `data/` → Convex). Until then, `data/` remains the durable input; Convex is empty of league history but the app runs.

10. **Verify checks**  
    Per [updating-downstream.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/updating-downstream.md) “Verify after an update”: `pnpm run check` (and e2e when ready). Fix breaks from the overlay before treating the port as done.

11. **Out of this ticket (next work)**  
    - Convex schema for Owners / Seasons / Matchups / Claims; import job reading `data/WatchYourMouthLeague/**`.  
    - Replace todos demo with first League-scoped feature ([customization.md](file:///Users/danirolopes/WorkProjects/convexplate/docs/customization.md) §5–6).  
    - Visual/IA and GT i18n (other map tickets).  
    - Ongoing plate sync via update-downstream skill + marker.

## Risk notes

- **Do not** put Vite/Next dual-root forever: plate expects app at repo root (`vite`, `client/`), not under `site/`.  
- **Do not** run plate `setup` in a way that deletes `data/`; setup only writes `.env.local` / Convex env / `.setup-done` ([SETUP.md](file:///Users/danirolopes/WorkProjects/convexplate/SETUP.md)).  
- Blind `cp -R` of plate over root would wipe `CONTEXT.md` / `.scratch/` / `data/` only if the copy tool replaces the whole root incorrectly — copy **named** plate paths into root, never `rm -rf` the destination root first.  
- `site/` currently binds to filesystem JSON at build time; after port, historical UI is gone until import + new routes exist — that is intentional (Convex SoR).

## Answer (gist)

Overlay convexplate at repo root (`client/`, `convex/`, `script/`, configs); delete Next.js `site/` after `pnpm run setup && pnpm run dev:all`; keep `data/`, extractors, and `CONTEXT.md`; write `.convexplate-last-commit` for future updates.
