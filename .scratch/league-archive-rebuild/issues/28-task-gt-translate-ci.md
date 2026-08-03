# Fill PT-BR translations via gt translate (+ CI)

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: claimed
Blocked by: 18

## Question

Run and wire `gt translate` so `client/src/_gt/pt-BR.json` is populated from `<T>` / `t()` source strings, and decide how CI keeps those files current (commit + drift check vs generate-on-build with a secret).

## Checklist

- [ ] Authenticate with General Translation (`gt auth`) — production API key for CLI, not browser `gtx-dev-*`
- [ ] Run `gt translate`; commit non-empty `client/src/_gt/pt-BR.json` (or agreed CI artifact flow)
- [ ] Add package script(s) for translate / local regen
- [ ] Wire CI (and/or build) so PT-BR files don't silently go stale
- [ ] Document required secrets (`GT_PROJECT_ID` / `GT_API_KEY`) in `.env.example` / env docs — keep production keys out of `VITE_*`
