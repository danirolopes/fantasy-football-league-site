# Setup Guide

Fantasy HoF local stack: Convex, Google OAuth emulation, and Resend invitation email emulation (convexplate downstream).

## Quick Start

```bash
pnpm install
pnpm run setup
pnpm run dev:all
```

1. Open `http://localhost:5173`
2. Sign in with a seeded emulator user — e.g. `platform@example.com` or `org-admin@example.com`

You do not need to manually create `.env.local` — `pnpm run setup` writes it.

## What `pnpm run setup` Does

- Installs dependencies if needed
- Bootstraps a **local Convex** development backend (anonymous mode when not logged in)
- Generates Convex Auth keys (`JWT_PRIVATE_KEY`, `JWKS`) non-interactively
- Sets `SITE_URL`, `CUSTOM_AUTH_SITE_URL`, `AUTH_GOOGLE_EMULATE_URL`, and Resend emulate env on Convex
- Writes `.setup-done` on success

## Dev Stack (`pnpm run dev:all`)

| Service              | Local port | Vite proxy        |
| -------------------- | ---------- | ----------------- |
| Vite (app)           | 5173       | —                 |
| Convex API           | 3210+      | `/_convex`        |
| Convex site / auth   | 3211+      | `/_convex_site`   |
| Google OAuth emulate | 4002       | `/google-emulate` |
| Resend emulate       | 4003       | `/resend-emulate` |
| Convex dashboard     | 6790, 6791 | `/_dashboard`     |

Exact Convex ports come from `.env.local` after setup.

## E2E Tests

```bash
pnpm run e2e:run     # headless — starts stack, seeds fixtures, runs Cypress
pnpm run e2e:open    # interactive Cypress UI
```

Run a single spec: `pnpm run e2e:run --spec cypress/e2e/03-onboarding.cy.ts`

Programmatic auth is configured automatically by the E2E stack — no `.env.local` secret needed. Most specs use test-login; `00-auth.cy.ts` and onboarding OAuth flows use the Google emulator UI.

## Vercel

Configure environment variables per [docs/environment.md](./docs/environment.md).

1. Import the GitHub repo in [Vercel](https://vercel.com/new) (framework Vite; `vercel.json` sets build/output).
2. **Production** env: set `CONVEX_DEPLOY_KEY` (Convex production deploy key). Optionally set `PUBLIC_APP_URL` to `https://fantasyhof.com.br`.
3. **Preview** env: set a separate Convex **preview** deploy key as `CONVEX_DEPLOY_KEY` so each PR gets its own Convex backend.
4. On the Convex deployment, set `SITE_URL` to `https://fantasyhof.com.br`, real `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`, and Resend credentials. Unset emulate URLs.
5. Google OAuth: Authorized JavaScript origin = apex `https://fantasyhof.com.br`; redirect URI stays on the Convex `.site` callback (not the SPA host).
6. Attach `fantasyhof.com.br`, `*.fantasyhof.com.br`, and `www.fantasyhof.com.br` (308→apex) on the Vercel project. After cutover, keep `fantasy.danirolopes.com.br` as indefinite 308 redirects to the matching fantasyhof URL.

Build command (from `vercel.json`): `pnpm run deploy:vercel` — runs `convex deploy` then `vite build` with `VITE_CONVEX_URL` injected.

## Troubleshooting

- **Missing `.env.local`**: run `pnpm run setup`
- **Port conflicts**: `dev:all` frees stale ports automatically; stop other Convex/Vite processes
- **Invitation tests fail**: ensure `dev:all` is running (Resend emulate on `:4003`)
- **E2E auth fails**: run `pnpm run e2e:setup` after `pnpm run setup`
