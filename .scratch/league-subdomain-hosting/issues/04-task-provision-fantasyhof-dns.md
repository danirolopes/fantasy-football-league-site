# Provision DNS and Vercel for fantasyhof.com.br + wildcard

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: task
Status: resolved
Blocked by: 01

## Question

Attach production hosting so apex `fantasyhof.com.br` and wildcard `*.fantasyhof.com.br` resolve to this Vercel project with working TLS — per findings from [Research Vercel wildcard hosting for fantasyhof.com.br](01-research-vercel-wildcard.md). Record the exact DNS records and Vercel domain entries used (no secrets).

## Checklist (HITL)

- [x] Add apex + `www` + wildcard domains on the Vercel project (per research)
- [x] Create required DNS records at the domain registrar / DNS host
- [x] Confirm TLS issued for apex and at least one test subdomain
- [x] Confirm SPA loads on apex and on a sample `{slug}.fantasyhof.com.br` (even before app routing is done)
- [x] Record in Answer: DNS host, record shapes, Vercel domain list, and any blocker left for cutover

## Answer

**Done 2026-08-09.** Production hosting for `fantasyhof.com.br` + wildcard is attached to Vercel project `fantasy-football-league-site` (`prj_WD520Cm19qIYp67NMhj1Fp9IDfP1`).

### DNS host / records

| Item | Value |
| ---- | ----- |
| Registrar / DNS host | Registro.br (`fantasyhof.com.br`, owner DARLO51) |
| Authoritative NS | `ns1.vercel-dns.com`, `ns2.vercel-dns.com` (set 2026-08-06; verified matching intended) |
| Apex A (public resolvers) | `216.198.79.65`, `64.29.17.65` (Vercel edge; managed under Vercel NS — no manual A/CNAME at registrar) |
| Wildcard / sample subdomain A | Same Vercel A pool (e.g. `test.fantasyhof.com.br`, `probe-slug.fantasyhof.com.br`) |
| Manual per-slug CNAME | None required |

NS cutover was already in place before this session; no further registrar change was needed.

### Vercel domain entries (project `fantasy-football-league-site`)

| Domain | Role |
| ------ | ---- |
| `fantasyhof.com.br` | Apex — **added this session** (was missing; caused `DEPLOYMENT_NOT_FOUND` on apex) |
| `*.fantasyhof.com.br` | Wildcard — already on project |
| `www.fantasyhof.com.br` | **Added this session** + **308 redirect → `fantasyhof.com.br`** |

Team domain ownership for `fantasyhof.com.br` already existed under `danirolopes-projects` with Edge Network on and Vercel nameservers.

### TLS

- Certificate SAN: `DNS:*.fantasyhof.com.br`, `DNS:fantasyhof.com.br` (Let's Encrypt via Vercel DNS-01).
- Confirmed HTTPS on apex, `www` (redirect), and sample subdomains (`test`, `probe-slug`).

### SPA load checks

| URL | Result |
| --- | ------ |
| `https://fantasyhof.com.br/` | 200 — Fantasy HoF `index.html` |
| `https://test.fantasyhof.com.br/` | 200 — same SPA |
| `https://probe-slug.fantasyhof.com.br/` | 200 — same SPA |
| `https://www.fantasyhof.com.br/` | 308 → `https://fantasyhof.com.br/` |

Host-based League routing is **not** implemented yet (SPA still path-based); serving the same production build on every host is enough for this ticket.

### Blockers left for cutover (not this ticket)

- `fantasy.danirolopes.com.br` still serves production traffic (redirect cutover = later ticket).
- Convex `SITE_URL` / Google OAuth / `PUBLIC_APP_URL` still aimed at the old host until cutover grilling.
- App rewrite / Invite / auth cookie work still outstanding (route-architecture + cutover tickets).
