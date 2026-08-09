# Ship League-host Invite URLs and hostname-based Invite OG

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: task
Status: resolved
Blocked by: 05, 06

## Question

Per [Grill League host routing architecture](05-grill-route-architecture.md): Convex/Settings emit absolute `https://{slug}.fantasyhof.com.br/invite/{token}` in production (path-only locally); soft-correct wrong-host Invite to the canonical League host; simplify crawler OG (`invite-meta` / middleware) to take League slug from Host instead of token-only Convex preview for the image/title path.

## Answer

Shipped Invite host URLs + Host-based OG (local stays path-based):

- **Share URLs:** Convex `buildInviteShareUrl` returns absolute League-host Invite when `SITE_URL` is fantasyhof apex; else `/invite/{token}`. Settings copy/display uses client `inviteUrl(leagueSlug, token)` (fantasyhof → absolute; local → path).
- **Soft-correct:** `/invite/$token` on fantasyhof hosts replaces to the canonical `{slug}.fantasyhof.com.br/invite/{token}` when Host slug ≠ preview League (token remains the capability); redeem waits until Host matches.
- **OG:** `getLeagueOgPreview` by slug; middleware / Vite bot middleware / `invite-meta` prefer Host (or `leagueSlug` query) for title/image, fall back to token preview. Shared host parse in `shared/league-host.ts`.

Auth cookie session and production cutover remain [Ship cross-subdomain Convex Auth cookie session](09-task-auth-cookie-session.md) / [Execute fantasyhof.com.br production cutover](10-task-execute-production-cutover.md).
