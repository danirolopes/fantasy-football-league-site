# Implement League host rewrite, URL helpers, and navigation wiring

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: task
Status: resolved
Blocked by: 05, 06

## Question

Land the routing architecture from [Grill League host routing architecture](05-grill-route-architecture.md): production rewrite input (Invite exception), env-aware URL helpers, wire directory/switcher/archive/login-return to those helpers with SPA same-origin nav, and SPA external redirect for apex `/league/:slug…` (edge 308 can land with cutover). Local/dev remains path-based.

## Answer

Shipped the ADR 0009 client routing slice (local stays path-based; fantasyhof hosts only):

- **Helpers:** `client/src/lib/league-host.ts` + `league-urls.ts` — `leagueOrigin` / `leaguePath` (`leagueUrl`) / `inviteUrl` / `apexUrl` / `loginUrl`; host mode gated on `*.fantasyhof.com.br`.
- **Rewrite:** `createLeagueHostRewrite` on `createRouter` when on fantasyhof — **input** maps League host → `/league/{slug}…`; **Invite + apex passthrough** paths (`/invite`, `/login`, `/leagues`, …) are not prefixed; **output** strips prefix so same-League archive `Link`s keep SPA public URLs.
- **Wiring:** Directory, switcher, landing, dashboard, home auto-open use `LeagueHomeLink` / `ApexPathLink`; login returns use `loginUrl(leagueUrl/inviteUrl)`; `validateLoginSearch` + `AuthForm` accept allowlisted absolute fantasyhof redirects.
- **Apex SPA redirect:** `/league/$leagueSlug` `beforeLoad` → `redirect({ href })` to the League host with `/league/:slug` stripped.
- **Tests:** `client/src/lib/league-urls.test.ts`.

Invite emit/OG Host slug and cookie `TokenStorage` remain [Ship League-host Invite URLs and hostname-based Invite OG](08-task-invite-host-urls-and-og.md) / [Ship cross-subdomain Convex Auth cookie session](09-task-auth-cookie-session.md). Edge 308s stay with cutover.
