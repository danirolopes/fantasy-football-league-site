# Environment

Where configuration lives for local dev, Railway, and production. Template reference: [.env.example](../.env.example).

## Layers

| Layer        | Purpose                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| `.env.local` | Local Convex URLs (`VITE_CONVEX_*`)                                     |
| Convex env   | Auth, OAuth, Resend, platform admin allowlist — set by `pnpm run setup` |
| Railway vars | Production cloud Convex, `PUBLIC_APP_URL`, deploy keys                  |

## Client (`.env.local`)

| Variable               | Required | Notes                                                          |
| ---------------------- | -------- | -------------------------------------------------------------- |
| `VITE_CONVEX_URL`      | Yes      | Convex HTTP API. Local loopback or Railway `/_convex` proxy    |
| `VITE_CONVEX_SITE_URL` | Yes      | Convex site URL for auth HTTP                                  |
| `VITE_GT_PROJECT_ID`   | No       | Optional GT browser project id (CDN / dev hot-reload)          |
| `VITE_GT_DEV_API_KEY`  | No       | Optional `gtx-dev-*` only — never put production API keys here |

## General Translation CLI (`.env.local`)

Committed locale files live under `client/src/_gt/`. `vite build` does not call the GT API.

| Variable        | Required for `pnpm run translate` | Notes                                             |
| --------------- | --------------------------------- | ------------------------------------------------- |
| `GT_PROJECT_ID` | Yes                               | From `pnpm exec gt auth` (production key)         |
| `GT_API_KEY`    | Yes                               | `gtx-api-*` production key — keep out of `VITE_*` |

Regen after UI copy changes: `pnpm run translate`, then commit `client/src/_gt/pt-BR.json`. CI runs `pnpm run translate:check` to reject an empty stub.

## Convex backend env

| Variable                                | Local dev                                              | Production               |
| --------------------------------------- | ------------------------------------------------------ | ------------------------ |
| `SITE_URL`                              | `http://localhost:5173`                                | Public app URL           |
| `CUSTOM_AUTH_SITE_URL`                  | Loopback or proxied site URL                           | Usually unset            |
| `AUTH_GOOGLE_EMULATE_URL`               | `http://localhost:4002` or proxied `/google-emulate`   | **Unset** — real Google  |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Unset in dev                                           | Real OAuth credentials   |
| `RESEND_BASE_URL`                       | `http://localhost:4003` or proxied `/resend-emulate`   | `https://api.resend.com` |
| `RESEND_API_KEY`                        | `re_emulate_test_key`                                  | Real Resend key          |
| `E2E_AUTH_SECRET`                       | Set automatically during E2E runs; cleared on teardown | **Unset**                |
| `E2E`                                   | Set automatically during E2E runs; cleared on teardown | **Unset**                |
| `PLATFORM_ADMIN_EMAILS`                 | e.g. `platform@example.com`                            | Your platform admins     |

## Railway proxy paths (PR preview)

When `PUBLIC_APP_URL` or `RAILWAY_PUBLIC_DOMAIN` points at Railway, setup and Vite proxy:

- `/_convex` → local Convex API
- `/_convex_site` → Convex site / auth callbacks
- `/google-emulate` → Google OAuth emulator
- `/resend-emulate` → Resend emulator
- `/_dashboard` → Convex dashboard UI

## Setup scripts

`pnpm run setup` (`script/setup.mjs`) configures Convex env for local and PR preview.

`pnpm run e2e:setup` seeds fixtures and pushes E2E-only Convex env (including programmatic auth) before Cypress.
