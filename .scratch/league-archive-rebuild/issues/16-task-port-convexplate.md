# Port convexplate into this repo

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 03, 08

## Question

Execute slice 1 of the implementation sequence ([ticket 08](08-grill-implementation-sequence.md)): overlay convexplate at repo root per [port plan](../research/convexplate-port.md), get `pnpm run setup` + `pnpm run dev:all` green, write `.convexplate-last-commit`, and remove Next.js `site/` once the plate app boots — keeping `data/`, `CONTEXT.md`, and `.scratch/`.

## Checklist

- [x] Overlay plate skeleton (`client/`, `convex/`, `script/`, configs, etc.) without destroying `data/` / `CONTEXT.md` / `.scratch/`
- [x] `pnpm run setup` and `pnpm run dev:all` succeed
- [x] Write `.convexplate-last-commit`
- [x] Delete Next.js `site/` after plate boots
- [x] Record any deviations from the port plan in the Answer

## Answer

Slice 1 done. Plate overlay at repo root from convexplate `995e8f16ccb1bf901801b1c6d42bae620a7cadee`; marker at `.convexplate-last-commit`. `pnpm run setup` wrote `.setup-done` + local anonymous Convex; `pnpm run dev:all` serves `http://localhost:5173` (Vite 200). `pnpm run check` green. Next.js `site/` removed. Kept `data/`, `CONTEXT.md`, `.scratch/`, product `scripts/`, product ADRs.

**Deviations from port plan:**

1. **ADR numbering** — product ADRs kept as `0001`–`0003` (already linked from tickets); plate template ADRs landed as [`docs/adr/0004-b2b-tenancy-and-platform-admin.md`](../../../docs/adr/0004-b2b-tenancy-and-platform-admin.md) and [`docs/adr/0005-yjs-collab-and-org-scoped-presence.md`](../../../docs/adr/0005-yjs-collab-and-org-scoped-presence.md).
2. **`pnpm-workspace.yaml`** — set `allowBuilds.core-js-pure: false` (plate still has the `set this to true or false` placeholder; unresolved value made `pnpm install` exit 1).
3. **`.oxfmtrc.json`** — ignore `data/**`, `.scratch/**`, `.agents/**`, `scripts/**` so archive JSON and product/agent trees don’t fail `format:check`.
4. **Skills** — union merge: kept dest skills; added plate-only (`update-downstream`, `shadcn`, etc.); merged `skills-lock.json`.
5. **Package name** — `fantasy-football-league-site` (not `saas-template`).
6. **Node** — local setup used nvm `22.22.2` per `.nvmrc`.

Product `scripts/extract-nfl-fantasy-logos.mjs` coexists with plate `script/` (singular).
