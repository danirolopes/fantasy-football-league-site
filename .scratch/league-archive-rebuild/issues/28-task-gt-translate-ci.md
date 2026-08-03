# Fill PT-BR translations via gt translate (+ CI)

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 18

## Question

Run and wire `gt translate` so `client/src/_gt/pt-BR.json` is populated from `<T>` / `t()` source strings, and decide how CI keeps those files current (commit + drift check vs generate-on-build with a secret).

## Checklist

- [x] Authenticate with General Translation (`gt auth`) — production API key for CLI, not browser `gtx-dev-*`
- [x] Run `gt translate`; commit non-empty `client/src/_gt/pt-BR.json` (or agreed CI artifact flow)
- [x] Add package script(s) for translate / local regen (`pnpm run translate`, `pnpm run translate:check`)
- [x] Wire CI (`translations` job → `translate:check`) — no GT secrets in build
- [x] Document required secrets (`GT_PROJECT_ID` / `GT_API_KEY`) in `.env.example` / `docs/environment.md` — keep production keys out of `VITE_*`
- [x] Fix dynamic `<T>{var}</T>` scan errors (nav + analytics hub → module-level `t()`)

## Answer

In-repo local translations; `vite build` stays free of GT secrets.

- Workflow: `pnpm exec gt auth -t production` → `pnpm run translate` → commit `client/src/_gt/pt-BR.json` (186 keys filled)
- Scripts: `translate` (`gt translate --src client/src/...`), `translate:check` (rejects empty/`{}` stub)
- CI: `translations` job runs `translate:check` only — no `GT_API_KEY` in CI/build
- Docs: `GT_PROJECT_ID` / `GT_API_KEY` in `.env.example` + `docs/environment.md`; `VITE_GT_*` remain optional browser-only
- Scan fix: league chrome nav + analytics hub link copy use module-level `t()` instead of `<T>{var}</T>`
- `gt.config.json` gained `_versionId` from the translate run
