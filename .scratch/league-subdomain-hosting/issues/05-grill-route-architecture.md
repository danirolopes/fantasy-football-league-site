# Grill League host routing architecture

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: grilling
Status: resolved
Blocked by: 02, 03
Assignee: cursor-agent

## Question

How should the SPA express League context from hostname vs path — concrete route-tree shape, link generation, apex↔subdomain navigation (directory, switcher, login return URL), and how Invite `/invite/<token>` binds to the League host — consistent with auth constraints from [Research Convex Auth across `*.fantasyhof.com.br`](02-research-convex-auth-subdomains.md) and patterns from [Research SPA host-based League routing patterns](03-research-spa-host-routing.md)?

## Answer

**Route tree:** Keep one internal `/league/$leagueSlug/…` tree. Production-only TanStack rewrite **input** maps `{slug}.fantasyhof.com.br` + path → that tree. **`/invite/<token>` is a rewrite exception** (no `/league/{slug}` prefix). Local/dev stays path-based.

**Invite:** Canonical absolute `https://{slug}.fantasyhof.com.br/invite/{token}` (`SITE_URL` remains apex for OAuth). Wrong-host Invite **soft-corrects** to the canonical League Invite URL; token is the capability. Crawler OG takes League slug from the **hostname** (simplifies token-only preview for OG image/title).

**Login return:** Absolute League/Invite URL after apex OAuth; allowlist `*.fantasyhof.com.br` in auth redirect callback.

**URL helpers:** Env-aware `leagueOrigin` / `leaguePath` / `inviteUrl` / `apexUrl` — prod absolute hosts, local path-shaped. Helpers are the URL source of truth for directory, switcher, **and** archive links; feed into TanStack `Link`/`navigate` so same-origin stays SPA and host changes hard-navigate. Rewrite **input** still resolves Host on load.

**Apex `/league/:slug…`:** Vercel **308** + SPA `redirect({ href })` to the League host with the prefix stripped.

ADR: [`docs/adr/0009-league-subdomain-routing.md`](../../../docs/adr/0009-league-subdomain-routing.md). Glossary: [`CONTEXT.md`](../../../CONTEXT.md) (public host + Invite Link). IA pointer: [`0003`](../../../docs/adr/0003-information-architecture.md).
