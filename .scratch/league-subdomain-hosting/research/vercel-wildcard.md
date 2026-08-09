# Research: Vercel wildcard hosting for fantasyhof.com.br

Question: What does Vercel require to serve one Vite SPA on both `fantasyhof.com.br` and `*.fantasyhof.com.br` (wildcard) — DNS records, dashboard domain setup, TLS, preview vs production limits, whether `Host` reaches the SPA/serverless functions unchanged, and any gotchas for SPA rewrites (`vercel.json`) plus optional `api/*` routes — so we can provision production correctly?

Primary sources (official Vercel docs, retrieved 2026-08-09):

- [Adding & Configuring a Custom Domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
- [Working with domains](https://vercel.com/docs/domains/working-with-domains)
- [Working with nameservers](https://vercel.com/docs/domains/working-with-nameservers)
- [Working with SSL Certificates](https://vercel.com/docs/domains/working-with-ssl)
- [Troubleshooting domains](https://vercel.com/docs/domains/troubleshooting)
- [Configuring Custom Domains (multi-tenant)](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains)
- [Multi-Tenant Platform Concepts](https://vercel.com/docs/platforms/multi-tenant-platforms/concepts)
- [Multi-tenant Limits](https://vercel.com/docs/platforms/multi-tenant-platforms/limits)
- [Request headers](https://vercel.com/docs/headers/request-headers)
- [vercel.json — rewrites](https://vercel.com/docs/project-configuration/vercel-json#rewrites)
- [Assigning a domain to a Git branch](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch)
- [Preview Deployment Suffix](https://vercel.com/docs/deployments/preview-deployment-suffix)
- [Limits overview](https://vercel.com/docs/limits)

Repo baseline: root [`vercel.json`](../../../vercel.json) — Vite framework, SPA rewrite to `/index.html`, explicit `/api/(.*)` rewrite, `api/og.ts` + `api/invite-meta.ts` functions.

## Verdict

To serve **one** Vercel project (this Vite SPA + `api/*` functions) on apex `fantasyhof.com.br` and every `{slug}.fantasyhof.com.br`:

1. Point the registrar’s **authoritative nameservers** for `fantasyhof.com.br` to Vercel (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`). Wildcards **require** this; A/CNAME alone is not enough for wildcard TLS.
2. In the project **Settings → Domains**, add **both** `fantasyhof.com.br` and `*.fantasyhof.com.br`.
3. Vercel auto-issues Let’s Encrypt certs (wildcard via **DNS-01**, which is why nameservers must be on Vercel). HTTPS works once DNS/NS propagate and verification succeeds.
4. Production custom domains attach to the **production** deployment by default. Preview deploys keep `*.vercel.app` URLs unless you assign a domain to a Git branch or use Preview Deployment Suffix / Enterprise multi-tenant preview URLs.
5. Serverless/`api/*` handlers receive the client-facing hostname in the `host` (and identical `x-forwarded-host`) request header. The static SPA itself has no server-side Host; the browser URL (`window.location.hostname`) is the client-side equivalent.
6. Existing SPA rewrites remain valid across all those hosts: filesystem/`api` routes win before rewrites; keep `/api` out of the catch-all; never rewrite `/.well-known`.

## Dashboard domain setup

| Step | What | Source |
| ---- | ---- | ------ |
| Open | Project → **Settings → Domains** → **Add Domain** | [Add a domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain) |
| Apex | Add `fantasyhof.com.br` | Same; multi-tenant guide also adds apex first |
| Wildcard | Add `*.fantasyhof.com.br` (prefix `*`) | [Using wildcard domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain#using-wildcard-domain); [Working with domains — Wildcard](https://vercel.com/docs/domains/working-with-domains) |
| Effect | Any `tenant.fantasyhof.com.br` resolves to the same project deployment without adding each slug | [Configuring domains](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains); [Concepts — Wildcard domains](https://vercel.com/docs/platforms/multi-tenant-platforms/concepts) |
| www | Dashboard may prompt to add `www`; optional redirect between apex and www is a separate domain + redirect config | [Add a domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain); [Configuring domains — redirects](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains) |

Wildcard domains **must** use the **nameservers** verification method. Saving a wildcard enables Vercel nameservers in the UI and shows the NS values to copy to the registrar ([Add a domain — Vercel Nameservers](https://vercel.com/docs/domains/working-with-domains/add-a-domain#vercel-nameservers)).

Default: domains on the project serve the **latest production** deployment unless you edit the domain and connect it to **Preview** + a Git branch ([Assign domain to a Git branch](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch); [Working with domains — Project assignment](https://vercel.com/docs/domains/working-with-domains)).

## DNS / nameservers (required for wildcard)

| Claim | Source |
| ----- | ------ |
| Vercel NS hosts: `ns1.vercel-dns.com`, `ns2.vercel-dns.com` | [Working with nameservers](https://vercel.com/docs/domains/working-with-nameservers); [Configuring domains](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains) |
| Wildcard **requires** nameservers method (not A/CNAME-only) | [Working with domains](https://vercel.com/docs/domains/working-with-domains); [Troubleshooting — Configuring nameservers for wildcard domains](https://vercel.com/docs/domains/troubleshooting#configuring-nameservers-for-wildcard-domains) |
| Reason: Vercel must create DNS records for Let’s Encrypt **DNS-01** challenges | [Working with SSL](https://vercel.com/docs/domains/working-with-ssl); [Troubleshooting](https://vercel.com/docs/domains/troubleshooting) |
| With Vercel NS, apex + first-level subdomains get DNS automatically; wildcards need no per-slug CNAME | [Working with nameservers — Benefits](https://vercel.com/docs/domains/working-with-nameservers) |
| If you change NS, **re-add** any records you need to keep (e.g. MX for email) in Vercel Domains DNS | [Add a domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain) warning; [Troubleshooting — Domains and emails](https://vercel.com/docs/domains/troubleshooting) |
| Non-wildcard alternatives (not sufficient alone for `*`): apex **A** record; subdomain **CNAME** to project-specific `*.vercel-dns-*.com` | [Add a domain — Configure](https://vercel.com/docs/domains/working-with-domains/add-a-domain) |
| NS changes can take **24–48 hours** to propagate | [Troubleshooting — DNS record propagation](https://vercel.com/docs/domains/troubleshooting); [Multi-tenant limits — DNS propagation](https://vercel.com/docs/platforms/multi-tenant-platforms/limits) |
| Vercel does **not** support pointing custom domains via **AAAA** / IPv6 yet | [Troubleshooting — IPv6 support](https://vercel.com/docs/domains/troubleshooting) |

**Provision recipe for fantasyhof.com.br**

1. At the registrar (or wherever NS are set), set nameservers to `ns1.vercel-dns.com` and `ns2.vercel-dns.com`.
2. In the Vercel project, add `fantasyhof.com.br` and `*.fantasyhof.com.br`.
3. In team **Domains** DNS on Vercel, restore MX/TXT/etc. needed for email or other services.
4. Wait for NS propagation; confirm domain status shows ready in the project Domains UI.

## TLS / certificates

| Claim | Source |
| ----- | ------ |
| Auto-generate Let’s Encrypt cert once domain is on a project and validation succeeds (after DNS/NS ready) | [Working with SSL](https://vercel.com/docs/domains/working-with-ssl) |
| Non-wildcard: **HTTP-01**; wildcard: **DNS-01** only → requires Vercel NS | [Working with SSL](https://vercel.com/docs/domains/working-with-ssl); [Troubleshooting — Common SSL](https://vercel.com/docs/domains/troubleshooting#common-ssl-certificate-issues) |
| Multi-tenant docs: certificates issued for subdomains under the wildcard (concepts: “single wildcard certificate covers all subdomains”; configuring-domains: “individual certificates for each subdomain on the fly”) | [Concepts — SSL](https://vercel.com/docs/platforms/multi-tenant-platforms/concepts); [Configuring domains](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains) |
| `/.well-known` is reserved — cannot redirect/rewrite (matters for HTTP-01 and ACME paths) | [Working with SSL](https://vercel.com/docs/domains/working-with-ssl); [Troubleshooting](https://vercel.com/docs/domains/troubleshooting) |
| Custom uploaded SSL: **Enterprise only** | [Working with SSL](https://vercel.com/docs/domains/working-with-ssl); [Multi-tenant Limits](https://vercel.com/docs/platforms/multi-tenant-platforms/limits) |
| If other CAA records exist, add `CAA` `0 issue "letsencrypt.org"` | [Troubleshooting — Missing CAA](https://vercel.com/docs/domains/troubleshooting#missing-caa-records) |
| Stale `_acme-challenge` TXT from a prior host can block issuance — remove if present | [Troubleshooting — Existing `_acme-challenge`](https://vercel.com/docs/domains/troubleshooting#existing-_acme-challenge-record) |

## Preview vs production limits

| Topic | Finding | Source |
| ----- | ------- | ------ |
| Where apex + `*.` go by default | Production branch / production environment | [Working with domains](https://vercel.com/docs/domains/working-with-domains); [Assign domain to Git branch](https://vercel.com/docs/domains/working-with-domains/assign-domain-to-a-git-branch) |
| Preview deploys | Default `*.vercel.app` URLs; custom domain can be reassigned to Preview + a Git branch | Same |
| Wildcard feature by plan | **All plans** (Hobby/Pro/Enterprise) support wildcard domains; still need Vercel NS | [Multi-tenant Limits — Wildcard domains](https://vercel.com/docs/platforms/multi-tenant-platforms/limits) |
| Domains per project | Hobby: **50**; Pro/Enterprise: unlimited\* (soft caps 100k / 1M) | [Add a domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain); [Limits](https://vercel.com/docs/limits); [Multi-tenant Limits](https://vercel.com/docs/platforms/multi-tenant-platforms/limits) |
| Counting tenants | One `*.fantasyhof.com.br` entry covers arbitrary League slugs — you do **not** add each slug as a separate custom domain | [Concepts — Wildcard domains](https://vercel.com/docs/platforms/multi-tenant-platforms/concepts) |
| Multi-tenant preview URLs (`tenant---…branch…`) | **Enterprise only** | [Multi-tenant Limits — Multi-tenant preview URLs](https://vercel.com/docs/platforms/multi-tenant-platforms/limits) |
| Preview Deployment Suffix | Team add-on; custom suffix domain must use Vercel NS and have an active wildcard cert | [Preview Deployment Suffix](https://vercel.com/docs/deployments/preview-deployment-suffix) |
| Subdomain label length | DNS label max **63** characters — long slug + long preview hostname can fail | [Multi-tenant Limits — Subdomain length](https://vercel.com/docs/platforms/multi-tenant-platforms/limits); [Configuring domains — Exceeding subdomain length](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains) |

**Implication for Fantasy HoF:** Production cutover is apex + `*.fantasyhof.com.br` on the production project. Previewing `{slug}.fantasyhof.com.br` against a PR is **not** the default Hobby/Pro path; use `vercel.app` previews, a branch-assigned custom domain, or Enterprise multi-tenant preview URLs.

## Does `Host` reach the app unchanged?

### Serverless / `api/*` (Vercel Functions)

Yes for hostname identity:

- Request header **`host`**: “the domain name as it was accessed by the client.” If the user hits a production/preview custom domain, **`host` is that custom domain**, not the underlying `*.vercel.app` deployment URL ([Request headers — `host`](https://vercel.com/docs/headers/request-headers)).
- **`x-forwarded-host`**: documented as identical to `host` ([Request headers — `x-forwarded-host`](https://vercel.com/docs/headers/request-headers)).
- Docs show reading `request.headers.get('host')` in `api/header.ts` (“other” / Node-style functions), which matches this repo’s `api/*.ts` style.

Multi-tenant routing docs resolve tenants from `request.headers.get('host')` (Next.js Proxy examples) ([Concepts](https://vercel.com/docs/platforms/multi-tenant-platforms/concepts); [Middleware and routing](https://vercel.com/docs/platforms/multi-tenant-platforms/middleware-and-routing)). Same Host-based idea applies to any function that reads the header.

Also available: `x-vercel-deployment-url` = unique deployment host (e.g. `*.vercel.app`), distinct from the public custom Host ([Request headers](https://vercel.com/docs/headers/request-headers)).

### Static Vite SPA

The SPA is static files; there is no server-side Host injection into `index.html`. Client code should use **`window.location.hostname`** / `location.host` (browser, not a Vercel header). Path-based SPA rewrites do not change the browser hostname.

## SPA rewrites + `api/*` gotchas

Repo today:

```json
"rewrites": [
  { "source": "/api/(.*)", "destination": "/api/$1" },
  { "source": "/((?!api/).*)", "destination": "/index.html" }
]
```

| Gotcha | Detail | Source |
| ------ | ------ | ------ |
| SPA catch-all is supported | Official example: rewrite `/(.*)` → `/index.html` for SPAs | [vercel.json — rewrites](https://vercel.com/docs/project-configuration/vercel-json#rewrites) |
| Filesystem wins | Rewrites do **not** override an existing static file or Vercel Function path; `source` should not be a real file path | Same (`source` should NOT be a file — filesystem precedence) |
| Keep `/api` reachable | Functions under `api/` are served as `/api/...`; a bare `/(.*)` → `index.html` can still be OK because filesystem/functions take precedence, but an explicit `/api` pass-through (as in this repo) makes intent clear and avoids accidental SPA capture for odd cases | [vercel.json — functions / rewrites](https://vercel.com/docs/project-configuration/vercel-json); [Working with SSL / troubleshooting — `/.well-known`](https://vercel.com/docs/domains/working-with-ssl) |
| Do not rewrite `/.well-known` | Reserved; blocks ACME / other well-known uses if rewritten | [Working with SSL](https://vercel.com/docs/domains/working-with-ssl) |
| Rewrites are host-agnostic | `vercel.json` rewrites match **path** (and optional `has`/`missing` conditions), not hostname — same rules apply on apex and every wildcard subdomain | [vercel.json — rewrites](https://vercel.com/docs/project-configuration/vercel-json#rewrites) |
| `has` conditions | Work when deployed; “does not yet work locally with `vercel dev`” | Same |

No official requirement to change `vercel.json` merely because multiple custom domains / a wildcard point at the project — routing config is per deployment, shared across all assigned domains.

## Operational gotchas checklist

1. **Must** move NS to Vercel for `*.fantasyhof.com.br` TLS — CNAME-only wildcards will not get certs ([Troubleshooting](https://vercel.com/docs/domains/troubleshooting)).
2. **Re-home DNS** (email MX, verification TXT, etc.) onto Vercel after NS cutover ([Add a domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain)).
3. Expect **24–48h** NS propagation; lower TTLs beforehand if possible ([Troubleshooting](https://vercel.com/docs/domains/troubleshooting)).
4. Add **both** apex and `*.` — wildcard alone does not replace apex assignment ([Configuring domains](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains)).
5. Decide **www** policy (add + redirect) separately ([Configuring domains](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains)).
6. Hobby **50 domains/project** is fine for apex + wildcard (+ optional www); unlimited League slugs under `*` ([Limits](https://vercel.com/docs/limits)).
7. Per-tenant **preview** on real League hostnames is Enterprise (or alternate preview strategies) ([Multi-tenant Limits](https://vercel.com/docs/platforms/multi-tenant-platforms/limits)).
8. Keep SPA rewrite from swallowing ACME/`api`; prefer current explicit `/api` rule + catch-all excluding `api/` ([vercel.json](https://vercel.com/docs/project-configuration/vercel-json#rewrites)).
9. App code: read League slug from **`host`** in `api/*`, from **`location.hostname`** in the SPA ([Request headers](https://vercel.com/docs/headers/request-headers)).

## Open items outside this ticket

- Convex Auth / cookie domain for `*.fantasyhof.com.br` — separate research ticket.
- Client routing architecture (how SPA maps slug → League) — separate research/grill tickets.
- Actual registrar NS cutover — provision task ticket.
