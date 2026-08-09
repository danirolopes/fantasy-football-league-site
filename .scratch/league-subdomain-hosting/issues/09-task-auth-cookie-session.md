# Ship cross-subdomain Convex Auth cookie session

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: task
Status: resolved
Blocked by: 02, 06
Assignee: cursor-agent

## Question

Per [Research Convex Auth across `*.fantasyhof.com.br`](02-research-convex-auth-subdomains.md) and the cutover plan in [Grill fantasyhof.com.br production cutover](06-grill-production-cutover.md): implement production cookie `TokenStorage` for `ConvexAuthProvider` (`Domain=fantasyhof.com.br`, `Path=/`, `Secure`, `SameSite=Lax`, no `HttpOnly` / no `__Host-`), plus `callbacks.redirect` allowlist for absolute `https://*.fantasyhof.com.br/…` return URLs, and login UI that can pass those absolute League/Invite return URLs. Local/dev may keep default storage. Required before the cutover window (done-check: apex login → League host still authenticated).

## Answer

- **Cookie session:** `createFantasyHofCookieStorage` / `fantasyHofAuthStorage` wired into `ConvexAuthProvider` only on fantasyhof hosts (`Domain=fantasyhof.com.br; Path=/; Secure; SameSite=Lax`; no `HttpOnly` / no `__Host-`). Local/dev keeps default `localStorage`.
- **OAuth redirect:** `callbacks.redirect` → `resolveOAuthRedirectTo` allowlists relative/`SITE_URL` paths plus absolute apex/League fantasyhof URLs (rejects `//` open redirects). Shared helper + tests in `shared/league-host.ts`.
- **Login UI:** already passes allowlisted absolute `redirectTo` via `AuthForm` / `loginUrl` / `validateLoginSearch` (from host-routing ticket).
- **Docs:** ADR 0009 + `docs/environment.md` note cookie session and apex `SITE_URL` / Google JS origin.

Live apex→League-host auth smoke stays with [Execute fantasyhof.com.br production cutover](10-task-execute-production-cutover.md).
