# Research Convex Auth across `*.fantasyhof.com.br`

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: research
Status: resolved

## Question

With `@convex-dev/auth` + Google OAuth as used in this repo, what env/config is required for **one session across apex and League subdomains** on `.fantasyhof.com.br` — cookie `Domain` / SameSite, `SITE_URL` / `CONVEX_SITE_URL` / `CUSTOM_AUTH_SITE_URL`, Google authorized origins & redirect URIs (apex-only vs every subdomain), and known limitations — so login can live on apex while Invite redeem and archive browsing work on `{slug}.fantasyhof.com.br` without re-auth?

## Answer

Default Convex Auth SPA sessions use **origin-scoped `localStorage`**, so apex login does **not** authenticate `{slug}.fantasyhof.com.br` until a custom `TokenStorage` shares tokens (e.g. cookies with `Domain=fantasyhof.com.br; Path=/; Secure; SameSite=Lax`, no `HttpOnly` / no `__Host-`). Set `SITE_URL=https://fantasyhof.com.br`; leave `CONVEX_SITE_URL` as Convex’s `.site` issuer; leave `CUSTOM_AUTH_SITE_URL` unset unless a Pro custom auth domain. Google needs **one** redirect URI on the Convex callback host and **apex** Authorized JavaScript origins (no wildcards / not every League host). Absolute League return URLs need `callbacks.redirect`.

Full write-up: [../research/convex-auth-subdomains.md](../research/convex-auth-subdomains.md) (branch `research/convex-auth-subdomains`).
