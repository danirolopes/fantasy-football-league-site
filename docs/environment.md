# Environment

Where configuration lives for local dev, Vercel, and production. Template reference: [.env.example](../.env.example).

## Layers

| Layer        | Purpose                                                                             |
| ------------ | ----------------------------------------------------------------------------------- |
| `.env.local` | Local Convex URLs (`VITE_CONVEX_*`)                                                 |
| Convex env   | Auth, OAuth, Resend, platform admin allowlist — set by `pnpm run setup` / dashboard |
| Vercel vars  | `CONVEX_DEPLOY_KEY` (production + preview keys), optional `PUBLIC_APP_URL`          |

## Client (`.env.local`)

| Variable               | Required | Notes                                                          |
| ---------------------- | -------- | -------------------------------------------------------------- |
| `VITE_CONVEX_URL`      | Yes      | Convex HTTP API. Local loopback or cloud `.convex.cloud`       |
| `VITE_CONVEX_SITE_URL` | Yes      | Convex site URL for auth HTTP                                  |
| `VITE_GT_PROJECT_ID`   | No       | Optional GT browser project id (CDN / dev hot-reload)          |
| `VITE_GT_DEV_API_KEY`  | No       | Optional `gtx-dev-*` only — never put production API keys here |

On Vercel, `pnpm run deploy:vercel` injects `VITE_CONVEX_URL` from the deploy key and bakes it into `api/invite-meta.ts` (plus `api/_generated/convexUrl.ts`) for invite OG serverless meta; you do not commit cloud URLs.

## General Translation CLI (`.env.local`)

Committed locale files live under `client/src/_gt/`. `vite build` does not call the GT API.

| Variable        | Required for `pnpm run translate` | Notes                                             |
| --------------- | --------------------------------- | ------------------------------------------------- |
| `GT_PROJECT_ID` | Yes                               | From `pnpm exec gt auth` (production key)         |
| `GT_API_KEY`    | Yes                               | `gtx-api-*` production key — keep out of `VITE_*` |

Regen after UI copy changes: `pnpm run translate`, then commit `client/src/_gt/pt-BR.json`. CI runs `pnpm run translate:check` to reject an empty stub.

## Convex backend env

| Variable                                | Local dev                                              | Production                                    |
| --------------------------------------- | ------------------------------------------------------ | --------------------------------------------- |
| `SITE_URL`                              | `http://localhost:5173`                                | Public apex URL (`https://fantasyhof.com.br`) |
| `CUSTOM_AUTH_SITE_URL`                  | Loopback or proxied site URL                           | Usually unset                                 |
| `AUTH_GOOGLE_EMULATE_URL`               | `http://localhost:4002` or proxied `/google-emulate`   | **Unset** — real Google                       |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Unset in dev                                           | Real OAuth credentials                        |
| `RESEND_BASE_URL`                       | `http://localhost:4003` or proxied `/resend-emulate`   | `https://api.resend.com`                      |
| `RESEND_API_KEY`                        | `re_emulate_test_key`                                  | Real Resend key                               |
| `E2E_AUTH_SECRET`                       | Set automatically during E2E runs; cleared on teardown | **Unset**                                     |
| `E2E`                                   | Set automatically during E2E runs; cleared on teardown | **Unset**                                     |
| `PLATFORM_ADMIN_EMAILS`                 | e.g. `platform@example.com`                            | Your platform admins                          |

Production auth notes: Convex Auth SPA sessions use cookie `TokenStorage` on `*.fantasyhof.com.br` (shared across apex and League hosts). Google Authorized JavaScript origin is the apex; the redirect URI stays on the Convex `.site` callback. Absolute League return URLs are allowlisted via `callbacks.redirect`.

## Vercel

| Variable            | Environment | Notes                                                                  |
| ------------------- | ----------- | ---------------------------------------------------------------------- |
| `CONVEX_DEPLOY_KEY` | Production  | Convex **production** deploy key                                       |
| `CONVEX_DEPLOY_KEY` | Preview     | Convex **preview** deploy key (separate value; one backend per branch) |
| `PUBLIC_APP_URL`    | Optional    | Canonical public apex URL (e.g. `https://fantasyhof.com.br`)           |

SPA routing is handled by `vercel.json` rewrites to `/index.html`.

## Local Vite proxy paths (dev)

When developing against local Convex, Vite proxies:

- `/_convex` → local Convex API
- `/_convex_site` → Convex site / auth callbacks
- `/google-emulate` → Google OAuth emulator
- `/resend-emulate` → Resend emulator
- `/_dashboard` → Convex dashboard UI

## Setup scripts

`pnpm run setup` (`script/setup.mjs`) configures Convex env for local development.

`pnpm run e2e:setup` seeds fixtures and pushes E2E-only Convex env (including programmatic auth) before Cypress.
