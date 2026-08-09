# Grill fantasyhof.com.br production cutover

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: grilling
Status: resolved
Blocked by: 01, 02, 04, 05
Assignee: cursor-agent

## Question

In what order do we flip DNS, Vercel domains, Convex/Google `SITE_URL` + OAuth settings, SPA deploy, and redirects from `fantasy.danirolopes.com.br` / apex `/league/:slug` so cutover is safe — including rollback posture and what “done” checks look like in production?

## Answer

**Canonical:** `fantasyhof.com.br` throughout. Dual-host window = old URLs still resolve, not a second product surface. DNS/TLS/Vercel for fantasyhof already done ([Provision DNS and Vercel for fantasyhof.com.br + wildcard](04-task-provision-fantasyhof-dns.md)).

**Order**

1. **Code deploy first** — host rewrite, URL helpers, cookie session on `.fantasyhof.com.br`, Invite host URLs/OG, apex `/league/:slug…` → League host. Old host still full SPA. Smoke-test on `fantasyhof.com.br`.
2. **Same cutover window** — flip Convex `SITE_URL` + Vercel `PUBLIC_APP_URL` to `https://fantasyhof.com.br`; add Google JS origin for apex; enable old-host → matching fantasyhof **308**s (apex paths → apex; `/league/:slug…` → `{slug}.fantasyhof.com.br…`).
3. **Done checks** (then remove old Google JS origin):
   - Apex landing + directory
   - Known League host archive home + nested path
   - Apex `/league/{slug}/…` → League host (prefix stripped)
   - Old host → matching fantasyhof URL
   - Sign in on apex → League host still authenticated
   - Invite absolute League-host URL + redeem (signed-out → apex login → return)
   - Unknown subdomain → apex + “League does not exist”
   - Google callback still Convex `.site`; JS origin includes apex

**Rollback:** none — forward-only; fix forward if broken.

**After cutover:** `fantasy.danirolopes.com.br` stays on the project as **indefinite 308 redirects** (no decommission deadline).

Follow-ons: [Ship cross-subdomain Convex Auth cookie session](09-task-auth-cookie-session.md), [Execute fantasyhof.com.br production cutover](10-task-execute-production-cutover.md).
