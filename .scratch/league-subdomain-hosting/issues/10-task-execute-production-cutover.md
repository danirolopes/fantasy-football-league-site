# Execute fantasyhof.com.br production cutover

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: task
Status: claimed
Blocked by: 06, 07, 08, 09
Assignee: cursor-agent

## Question

Run the cutover window from [Grill fantasyhof.com.br production cutover](06-grill-production-cutover.md): after phase-1 code is live and smoked on `fantasyhof.com.br`, flip Convex `SITE_URL` + Vercel `PUBLIC_APP_URL` to `https://fantasyhof.com.br`, add Google Authorized JavaScript origin for the apex, enable permanent 308s from `fantasy.danirolopes.com.br` to the matching fantasyhof URL, pass the eight-point done checklist, then remove the old Google JS origin. Forward-only; leave the old host as indefinite redirects. Update `docs/environment.md` / `docs/customization.md` if production URL examples still cite the old host.

## Checklist (HITL)

- [ ] **Blocker:** merge/deploy phase-1 code (`research/spa-host-routing` @ `eddbfad`) to production — live build is still pre-subdomain (Aug 7); old host still 200 SPA
- [ ] Confirm phase-1 deploy smoked on `fantasyhof.com.br` (rewrite, helpers, cookie session, Invite host URLs) — old host still SPA
- [ ] Set Convex production `SITE_URL=https://fantasyhof.com.br`
- [ ] Set Vercel `PUBLIC_APP_URL=https://fantasyhof.com.br` (if used)
- [ ] Add Google JS origin `https://fantasyhof.com.br` (keep old origin until checklist passes)
- [ ] Enable old-host → fantasyhof 308 redirects (see Comments for `vercel.json` snippet) + apex `/league/:slug…` edge 308s if not relying on SPA alone
- [ ] Pass eight-point done checklist from ticket 06 Answer
- [ ] Remove old Google JS origin for `fantasy.danirolopes.com.br`
- [x] Update `SETUP.md` production URL examples to fantasyhof (env.md already updated)
- [ ] Record in Answer: exact env values flipped, redirect rules, checklist results (no secrets)

## Comments

### 2026-08-09 — claimed; cutover blocked on phase-1 deploy

**Live reality check**

| Host | Status |
| ---- | ------ |
| `fantasyhof.com.br` | 200 SPA, `last-modified: Fri, 07 Aug 2026` (pre–host-rewrite build) |
| `{slug}.fantasyhof.com.br` | same etag / same build |
| `fantasy.danirolopes.com.br` | still 200 SPA (no 308 yet) |

Phase-1 implementation (tickets 07–09) lives on branch `research/spa-host-routing` commit `eddbfad` (“League subdomains”), not on `main` / not deployed. Convex MCP not authorized in this session; no `vercel` CLI — env flips + Google console are human-only.

**AFK done this claim:** `SETUP.md` Vercel section now cites `fantasyhof.com.br` + cookie/OAuth notes.

**`vercel.json` redirects to add in the cutover window (after fantasyhof smoke, same deploy as env flip or immediate follow-up deploy):**

```json
"redirects": [
  {
    "source": "/league/:slug",
    "has": [{ "type": "host", "value": "fantasy.danirolopes.com.br" }],
    "destination": "https://:slug.fantasyhof.com.br/",
    "permanent": true
  },
  {
    "source": "/league/:slug/:path*",
    "has": [{ "type": "host", "value": "fantasy.danirolopes.com.br" }],
    "destination": "https://:slug.fantasyhof.com.br/:path*",
    "permanent": true
  },
  {
    "source": "/:path*",
    "has": [{ "type": "host", "value": "fantasy.danirolopes.com.br" }],
    "destination": "https://fantasyhof.com.br/:path*",
    "permanent": true
  },
  {
    "source": "/league/:slug",
    "has": [{ "type": "host", "value": "fantasyhof.com.br" }],
    "destination": "https://:slug.fantasyhof.com.br/",
    "permanent": true
  },
  {
    "source": "/league/:slug/:path*",
    "has": [{ "type": "host", "value": "fantasyhof.com.br" }],
    "destination": "https://:slug.fantasyhof.com.br/:path*",
    "permanent": true
  }
]
```

Order matters: League-path rules before the catch-all `/:path*` on the old host.
