# Execute fantasyhof.com.br production cutover

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: task
Status: claimed
Blocked by: 06, 07, 08, 09
Assignee: cursor-agent

## Question

Run the cutover window from [Grill fantasyhof.com.br production cutover](06-grill-production-cutover.md): after phase-1 code is live and smoked on `fantasyhof.com.br`, flip Convex `SITE_URL` + Vercel `PUBLIC_APP_URL` to `https://fantasyhof.com.br`, add Google Authorized JavaScript origin for the apex, enable permanent 308s from `fantasy.danirolopes.com.br` to the matching fantasyhof URL, pass the eight-point done checklist, then remove the old Google JS origin. Forward-only; leave the old host as indefinite redirects. Update `docs/environment.md` / `docs/customization.md` if production URL examples still cite the old host.

## Checklist (HITL)

- [x] **Blocker:** merge/deploy phase-1 code — live @ `9defd3c` on `fantasyhof.com.br` (bundle has host rewrite + cookie `Domain`)
- [ ] Confirm phase-1 deploy smoked on `fantasyhof.com.br` (rewrite, helpers, cookie session, Invite host URLs)
- [ ] Set Convex production `SITE_URL=https://fantasyhof.com.br` (**human**)
- [ ] Set Vercel `PUBLIC_APP_URL=https://fantasyhof.com.br` if set (**human**)
- [ ] Add Google JS origin `https://fantasyhof.com.br`; keep old origin until done checks (**human**)
- [x] Old-host + apex `/league/:slug…` 308s landed in `vercel.json` (needs commit/deploy to go live)
- [ ] Pass eight-point done checklist from ticket 06 Answer
- [ ] Remove old Google JS origin for `fantasy.danirolopes.com.br` (**human**, after checklist)
- [x] Update `SETUP.md` production URL examples to fantasyhof (env.md already updated)
- [ ] Record in Answer: exact env values flipped, redirect rules, checklist results (no secrets)

## Comments

### 2026-08-09 — claimed; cutover blocked on phase-1 deploy

**Live reality check (superseded — see next comment)**

| Host | Status |
| ---- | ------ |
| `fantasyhof.com.br` | 200 SPA, `last-modified: Fri, 07 Aug 2026` (pre–host-rewrite build) |
| `{slug}.fantasyhof.com.br` | same etag / same build |
| `fantasy.danirolopes.com.br` | still 200 SPA (no 308 yet) |

Phase-1 implementation (tickets 07–09) lives on branch `research/spa-host-routing` commit `eddbfad` (“League subdomains”), not on `main` / not deployed. Convex MCP not authorized in this session; no `vercel` CLI — env flips + Google console are human-only.

**AFK done this claim:** `SETUP.md` Vercel section now cites `fantasyhof.com.br` + cookie/OAuth notes.

### 2026-08-09 — phase-1 deploy confirmed live

- `main` @ `9defd3c` (“Setup”) on `origin/main`; Vercel production deploy embeds that SHA (`VITE_VERCEL_GIT_COMMIT_SHA`).
- Prod `main-*.js` contains `fantasyhof.com.br` apex const, reserved labels, and cookie `Domain=${apex}` — host rewrite + cookie session code is in the live bundle.
- Old host still **200 SPA** (redirects not enabled yet) — correct for pre-cutover smoke window.

### 2026-08-09 — human owns Convex + Google; agent lands redirects

Human will flip Convex `SITE_URL` and Google Authorized JavaScript origins. Agent added `vercel.json` `redirects` (old host → fantasyhof; apex `/league/:slug…` → League host). **Not live until commit + Vercel deploy.**

**Human flip values (copy/paste)**

| Where | Action |
| ----- | ------ |
| Convex production env | `SITE_URL` = `https://fantasyhof.com.br` (no trailing slash) |
| Vercel project env (optional) | `PUBLIC_APP_URL` = `https://fantasyhof.com.br` |
| Google Cloud OAuth client → Authorized JavaScript origins | **Add** `https://fantasyhof.com.br` (keep `https://fantasy.danirolopes.com.br` until eight-point passes) |
| Google redirect URI | **Do not change** — stays Convex `.site` callback (`https://enchanted-wren-547.convex.site/api/auth/callback/google` or current production `.site`) |
| After eight-point pass | Remove `https://fantasy.danirolopes.com.br` from Authorized JavaScript origins |

### 2026-08-09 — deploy `a76d09e` live; root/trailing-slash gaps

Verified against production after env flip + redirect deploy:

| Check | Result |
| ----- | ------ |
| Old `/league/wyml` | 308 → `https://wyml.fantasyhof.com.br/` |
| Old `/league/wyml/seasons/2024` | 308 → League host nested path |
| Apex `/league/wyml` (+ nested) | 308 → League host |
| Old `/leagues`, `/login` | 308 → fantasyhof apex paths |
| Old `/` | **200** — `/:path*` did not match root |
| Old + apex `/league/wyml/` | **200** — trailing-slash League home missed |

Fix staged in working tree: explicit `/` + `/league/:slug/` rules; catch-all `/(.*)`. Needs commit/deploy.
