# Host every League on `{slug}.fantasyhof.com.br`

Label: `wayfinder:map`

## Destination

Production Fantasy HoF is served from **`fantasyhof.com.br`**: each League lives at **`{leagueSlug}.fantasyhof.com.br`** (host *is* the League — no `/league/:slug` prefix on that host). Apex keeps landing, public League directory, Platform Admin, and login/OAuth. Invite Links live on the League subdomain. One signed-in session across `.fantasyhof.com.br`. Old host `fantasy.danirolopes.com.br` and apex `/league/:slug` URLs permanently redirect to the canonical host/path. Local/dev stays path-based (`/league/:slug`). Done when that URL model works in production (DNS/TLS, auth, SPA routing, redirects, Invite redeem) and docs/CONTEXT reflect the public host.

## Notes

- **Execution is in scope** for this map (destination is working production hosting, not only a spec).
- Domain: [`CONTEXT.md`](../../CONTEXT.md) — League slug, Invite Link, Platform Admin, public vs private League. Skills: grilling, domain-modeling, research; consult [`docs/adr/0003-information-architecture.md`](../../docs/adr/0003-information-architecture.md), [`docs/adr/0009-league-subdomain-routing.md`](../../docs/adr/0009-league-subdomain-routing.md), [`docs/environment.md`](../../docs/environment.md), [`docs/customization.md`](../../docs/customization.md).
- **Standing preferences (locked while charting):**
  - Canonical product host: `fantasyhof.com.br`; League host: `{leagueSlug}.fantasyhof.com.br`.
  - On League subdomain, drop `/league/:slug` — archive at `/`, `/seasons/…`, `/owners/…`, `/analytics/…`; Invite at `/invite/<token>`.
  - Apex: landing + directory, Platform Admin, login/OAuth callbacks; League switcher navigates cross-subdomain.
  - Auth: single session via cookies on `.fantasyhof.com.br`; private League + signed out → apex login with return URL + error; unknown League subdomain → apex landing + toast “League does not exist”.
  - Reserved labels (never League slugs): `www`, `app`, `api`, `admin`, `auth`, `mail`, `static`; `www` → apex.
  - Local/dev: keep path-based `/league/:slug`; host-based resolution only on deployed `fantasyhof.com.br` (+ wildcard).
  - Old host `fantasy.danirolopes.com.br` is redirect-only to the matching `fantasyhof.com.br` URL.

## Decisions so far

<!-- the index — one line per closed ticket: enough to judge relevance, then zoom the link for the detail the ticket holds -->

- [Research Vercel wildcard hosting for fantasyhof.com.br](issues/01-research-vercel-wildcard.md) — Point NS to Vercel; add apex + `*.fantasyhof.com.br`; DNS-01 TLS; Host reaches functions/SPA; write-up [research/vercel-wildcard.md](research/vercel-wildcard.md).
- [Research Convex Auth across `*.fantasyhof.com.br`](issues/02-research-convex-auth-subdomains.md) — Default SPA session is origin `localStorage` (no cross-subdomain); need custom cookie `TokenStorage` on `.fantasyhof.com.br`; `SITE_URL` = apex; Google: one Convex `.site` callback + apex JS origins; write-up [research/convex-auth-subdomains.md](research/convex-auth-subdomains.md).
- [Research SPA host-based League routing patterns](issues/03-research-spa-host-routing.md) — Keep one `/league/$leagueSlug` tree; prod-only TanStack `rewrite` maps host ↔ path; apex path redirects via `redirect({ href })`; write-up [research/spa-host-routing.md](research/spa-host-routing.md).
- [Provision DNS and Vercel for fantasyhof.com.br + wildcard](issues/04-task-provision-fantasyhof-dns.md) — Registro.br NS already on Vercel; project now has apex + `*.` + `www` (308→apex); TLS SAN covers apex+wildcard; SPA 200 on apex and sample subdomains. Old host / Convex OAuth cutover still open.
- [Grill League host routing architecture](issues/05-grill-route-architecture.md) — Single tree + rewrite input (Invite exception); helper-built URLs for directory/switcher/archive; absolute login return + Invite; OG slug from Host; wrong-host Invite soft-correct; apex `/league` 308+SPA; ADR [0009](../../docs/adr/0009-league-subdomain-routing.md).
- [Grill fantasyhof.com.br production cutover](issues/06-grill-production-cutover.md) — Code deploy first, then same-window `SITE_URL`/`PUBLIC_APP_URL`/Google JS origin + old-host 308s; forward-only; indefinite old-host redirects; eight-point done checks.
- [Implement League host rewrite, URL helpers, and navigation wiring](issues/07-task-implement-league-host-routing.md) — Fantasyhof-only rewrite input (Invite/apex passthrough) + output; helpers + directory/switcher/login-return wiring; apex `/league/:slug` SPA `redirect({ href })`; local path-based.
- [Ship League-host Invite URLs and hostname-based Invite OG](issues/08-task-invite-host-urls-and-og.md) — Absolute Invite share URLs on fantasyhof (`inviteUrl` + Convex when `SITE_URL` apex); wrong-host soft-correct; crawler OG prefers Host slug via `getLeagueOgPreview`.
- [Ship cross-subdomain Convex Auth cookie session](issues/09-task-auth-cookie-session.md) — Fantasyhof cookie `TokenStorage` on `.fantasyhof.com.br`; `callbacks.redirect` allowlists League absolute returns; local keeps `localStorage`.

## Not yet specified

- How Cypress/e2e exercises League hosts (path mode vs real hosts)
- SEO canonical tags and sitemap for subdomain archives
- Enforcing reserved slugs at League provision time (and any live collisions)
- Private League + signed-in non-Member gate under the new host model (keep soft name gate?)

## Out of scope

- Changing League slug after create (Motto/name editable; slug stays stable — already product law)
- Per-League custom domains (only `*.fantasyhof.com.br`)
- Keeping `fantasy.danirolopes.com.br` as a second canonical host
- Local wildcard DNS / `*.localhost` as a v1 requirement
