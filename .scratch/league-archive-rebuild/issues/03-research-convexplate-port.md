# Research convexplate downstream port into this repo

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: research
Status: resolved

## Question

Using convexplate at `/Users/danirolopes/WorkProjects/convexplate` (especially `docs/updating-downstream.md` and related setup docs), what is the concrete port plan into `fantasy-football-league-site` — which files/layout replace `site/`, what to keep (`data/`, extractors, CONTEXT), and the ordered steps to a running plate-based app in this repo without losing the historical archive inputs?

## Answer

Overlay convexplate’s root app skeleton (`client/`, `convex/`, `script/`, `cypress/`, `docs/`, root pnpm/Vite/Convex configs) into this repo; remove Next.js `site/` after `pnpm run setup` + `pnpm run dev:all` succeeds; keep `data/` (JSON + extractors), `CONTEXT.md`, and `.scratch/`; write `.convexplate-last-commit` for later incremental ports.

Full plan + citations: [../research/convexplate-port.md](../research/convexplate-port.md)
