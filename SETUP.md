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

Run a single spec: `pnpm run e2e:run --spec cypress/e2e/08-form.cy.ts`

Programmatic auth is configured automatically by the E2E stack — no `.env.local` secret needed. Most specs use test-login; `00-auth.cy.ts` and onboarding OAuth flows use the Google emulator UI.

## Railway

Configure environment variables per [docs/environment.md](./docs/environment.md).

- **Production**: set `CONVEX_DEPLOY_KEY`, cloud `VITE_CONVEX_URL`, real Google OAuth, and Resend API key
- **PR preview** (`local` / `pr` envs): uses local Convex on Railway; do not inherit production Convex URLs

## Troubleshooting

- **Missing `.env.local`**: run `pnpm run setup`
- **Port conflicts**: `dev:all` frees stale ports automatically; stop other Convex/Vite processes
- **Invitation tests fail**: ensure `dev:all` is running (Resend emulate on `:4003`)
- **E2E auth fails**: run `pnpm run e2e:setup` after `pnpm run setup`
