# Research: Convex Auth across `*.fantasyhof.com.br`

Question: With `@convex-dev/auth` + Google OAuth as used in this repo, what env/config is required for **one session across apex and League subdomains** on `.fantasyhof.com.br` — cookie `Domain` / SameSite, `SITE_URL` / `CONVEX_SITE_URL` / `CUSTOM_AUTH_SITE_URL`, Google authorized origins & redirect URIs (apex-only vs every subdomain), and known limitations — so login can live on apex while Invite redeem and archive browsing work on `{slug}.fantasyhof.com.br` without re-auth?

Date: 2026-08-09  
Package: `@convex-dev/auth@0.0.90` (this repo)  
Primary sources:

- Convex Auth: [Manual Setup](https://labs.convex.dev/auth/setup/manual), [OAuth](https://labs.convex.dev/auth/config/oauth), [Google](https://labs.convex.dev/auth/config/oauth/google), [Advanced](https://labs.convex.dev/auth/advanced), [Security](https://labs.convex.dev/auth/security), [server API (`redirect` callback)](https://labs.convex.dev/auth/api_reference/server), [react API (`storage`)](https://labs.convex.dev/auth/api_reference/react)
- Installed library source: `node_modules/@convex-dev/auth` → `dist/server/implementation/redirects.js`, `dist/server/oauth/convexAuth.js`, `dist/server/cookies.js`, `dist/server/implementation/index.js`, `src/react/client.tsx` (upstream [get-convex/convex-auth](https://github.com/get-convex/convex-auth))
- Google: [OAuth web server (redirect URI validation)](https://developers.google.com/identity/protocols/oauth2/web-server#uri-validation), [JS origins validation](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow#origin-validation), [OAuth policies](https://developers.google.com/identity/protocols/oauth2/policies)
- Cookie semantics: [MDN `Set-Cookie`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#attributes) (`Domain`, `SameSite`, `__Host-` prefix)
- This repo: `convex/auth.ts`, `convex/auth.config.ts`, `convex/lib/googleProvider.ts`, `client/src/main.tsx`, `client/src/components/auth-form.tsx`, `docs/environment.md`, `SETUP.md`

## Verdict

**Default Convex Auth (Vite SPA) does not share a session across apex and League subdomains.** Tokens live in **origin-scoped `localStorage`**, not in a `.fantasyhof.com.br` cookie. One session across hosts requires a **custom `TokenStorage`** (typically first-party cookies with `Domain=fantasyhof.com.br`) passed to `ConvexAuthProvider`.

OAuth itself can stay **apex-only**: Google’s **Authorized redirect URI** is the **Convex HTTP Actions** callback (`*.convex.site/.../callback/google` or a Pro custom auth domain), **not** the SPA host. **Authorized JavaScript origins** need the apex SPA origin if login starts there; Google **forbids wildcards**, so you cannot register `*.fantasyhof.com.br`. Post-login return to a League host needs a custom `callbacks.redirect` (default allowlist is `SITE_URL` only).

## How auth works in this repo (baseline)

| Piece | Behavior |
| --- | --- |
| Provider | Google via `@auth/core/providers/google` when `AUTH_GOOGLE_ID` is set; else local emulate (`convex/lib/googleProvider.ts`) |
| SPA shell | `ConvexAuthProvider` with default storage (`client/src/main.tsx`) |
| Sign-in | `signIn('google', { redirectTo })` with **relative** paths only (`auth-form.tsx`) |
| JWT issuer config | `auth.config.ts` → `domain: process.env.CONVEX_SITE_URL`, `applicationID: 'convex'` |
| Product `SITE_URL` | Convex env; also used for invite accept URLs (`convex/lib/invitations.ts`); docs say production public app URL |

## Session storage: cookies vs `localStorage` (critical)

Convex Auth documents why SPA credentials are JS-accessible ([Security](https://labs.convex.dev/auth/security)):

1. The Convex backend is a **third-party** host relative to the SPA → third-party cookies are blocked in browsers such as Safari.
2. Browsers do not support server-only cookies for **WebSocket** auth.
3. React Native cookie support is poor.

Therefore the library stores:

1. Refresh token (session continuity)
2. JWT access token (sent on the Convex WebSocket)

**Default storage = `localStorage`** ([Security](https://labs.convex.dev/auth/security); [react API](https://labs.convex.dev/auth/api_reference/react)). Storage keys are namespaced by deployment URL (`__convexAuthJWT_<namespace>`, etc. in `client.tsx`).

`localStorage` is **per origin** (`https://fantasyhof.com.br` ≠ `https://slug.fantasyhof.com.br`). **Out of the box, login on apex does not authenticate League subdomains.**

### Custom storage for cross-subdomain session

`ConvexAuthProvider` accepts `storage` implementing `getItem` / `setItem` / `removeItem` ([react API](https://labs.convex.dev/auth/api_reference/react)). A cookie-backed adapter is the path that matches the map preference (“cookies on `.fantasyhof.com.br`”).

If using cookies for that adapter ([MDN `Set-Cookie`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#attributes)):

| Attribute | Recommended value | Why |
| --- | --- | --- |
| `Domain` | `fantasyhof.com.br` (leading `.` ignored by modern browsers) | Cookie available to apex **and** all subdomains |
| `Path` | `/` | App-wide |
| `Secure` | yes (HTTPS prod) | Required for sensible production cookie use |
| `SameSite` | `Lax` | Apex ↔ League hosts are **same-site** (schemeful same-site / eTLD+1); `Lax` covers top-level navigations between them. `None` is for true cross-site and forces `Secure` |
| `HttpOnly` | **must be unset** for this adapter | Tokens must be readable from JS to attach to the Convex WebSocket ([Security](https://labs.convex.dev/auth/security)) |
| Cookie name prefix | **Do not use `__Host-`** | `__Host-` forbids `Domain` and is host-only ([MDN cookie prefixes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#cookie_prefixes)) |

**Limitation:** JS-readable cookies (or `localStorage`) remain XSS-sensitive; Convex Auth already treats that as the SPA threat model ([Security](https://labs.convex.dev/auth/security)).

**Not applicable to this SPA:** Next.js Convex Auth cookies use `__Host-` + host-only scope ([nextjs cookies source](https://github.com/get-convex/convex-auth/blob/main/src/nextjs/server/cookies.ts)) — they **cannot** be shared across subdomains. This repo is Vite + `ConvexAuthProvider`, not `@convex-dev/auth/nextjs`.

### OAuth dance cookies (Convex `.site`) — separate concern

During OAuth, Convex Auth sets short-lived PKCE/state/`redirectTo` cookies on the **Convex HTTP Actions host** with `SharedCookieOptions`: `httpOnly`, `sameSite: "none"`, `secure`, `path: "/"`, `partitioned`, and often a `__Host-` name prefix (`dist/server/cookies.js`, `dist/server/oauth/convexAuth.js`). Those cookies are **host-only to `*.convex.site`** (or a custom Convex auth domain). They do **not** implement the product session across Fantasy HoF hosts.

## Env vars

| Variable | Role | Production recommendation for Fantasy HoF |
| --- | --- | --- |
| `SITE_URL` | Post-OAuth / magic-link destination base; default redirect allowlist ([Manual Setup](https://labs.convex.dev/auth/setup/manual); `redirects.js`) | `https://fantasyhof.com.br` (apex, no trailing slash). Relative `redirectTo` values become `{SITE_URL}{path}`. |
| `CONVEX_SITE_URL` | Built-in Convex HTTP Actions URL (`.site`). JWT issuer in OpenID discovery; `auth.config.ts` `domain`; default OAuth callback/sign-in base ([OAuth](https://labs.convex.dev/auth/config/oauth); library `index.js` / `convexAuth.js`) | Leave as Convex-managed value. Do **not** point this at the SPA. |
| `CUSTOM_AUTH_SITE_URL` | Optional override for OAuth **callback/sign-in URL host** when using a **Convex Pro custom domain** for HTTP Actions ([Advanced](https://labs.convex.dev/auth/advanced)). Example: `https://convex.example.com` | **Unset** unless you configure a custom Convex HTTP domain. Locally, setup may set this for Vite proxy loopback (`docs/environment.md`, `script/setup.mjs`). |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth client ([Google guide](https://labs.convex.dev/auth/config/oauth/google)) | Production credentials; unset emulate URL |
| `VITE_CONVEX_URL` / `VITE_CONVEX_SITE_URL` | Client → Convex API / site ([docs/environment.md](../../../docs/environment.md)) | Same Convex deployment for all hosts (one backend) |

Repo docs already: production `SITE_URL` = public app URL; `CUSTOM_AUTH_SITE_URL` usually unset in prod ([docs/environment.md](../../../docs/environment.md), [SETUP.md](../../../SETUP.md)).

## Google OAuth console config

Flow (Convex Auth):

1. Browser on SPA calls `signIn('google')` → redirects to Convex `/api/auth/signin/google`.
2. Convex redirects to Google.
3. Google redirects to **Convex** `{CUSTOM_AUTH_SITE_URL ?? CONVEX_SITE_URL}/api/auth/callback/google` ([OAuth](https://labs.convex.dev/auth/config/oauth); `callbackUrl()` in `convexAuth.js`).
4. Convex issues a one-time `code` and **302**s to `SITE_URL` (or validated `redirectTo`) with `?code=…`.
5. SPA `ConvexAuthProvider` exchanges `code` and stores tokens.

### Authorized redirect URIs

- **One** URI for the deployment:  
  `https://<deployment>.convex.site/api/auth/callback/google`  
  (or `https://<custom-auth-domain>/api/auth/callback/google` if `CUSTOM_AUTH_SITE_URL` is set) — [Google Convex Auth guide](https://labs.convex.dev/auth/config/oauth/google).
- **Not** apex and **not** every League subdomain. Google forbids `*` wildcards in redirect URIs ([URI validation](https://developers.google.com/identity/protocols/oauth2/web-server#uri-validation)).
- Separate Google OAuth clients for dev vs prod ([OAuth production setup](https://labs.convex.dev/auth/config/oauth)).

### Authorized JavaScript origins

Convex’s Google guide registers the **SPA origin** (e.g. `http://localhost:5173`) as an Authorized JavaScript origin ([Google guide](https://labs.convex.dev/auth/config/oauth/google)).

For production with **login only on apex**:

- Register `https://fantasyhof.com.br` (and `https://www.fantasyhof.com.br` only if that host actually serves the login SPA).
- **Do not** need every `{slug}.fantasyhof.com.br` if OAuth is never started from those hosts.
- Wildcards (`*`) are **forbidden** in JavaScript origins ([JS origin validation](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow#origin-validation)).

If a League subdomain ever initiates Google sign-in, that exact origin must be listed too (no wildcard). Product preference: keep OAuth on apex.

## Returning to a League subdomain after login

Default redirect allowlist (`redirects.js` / [server API](https://labs.convex.dev/auth/api_reference/server)):

- Relative paths / query → prefixed with `SITE_URL`
- Absolute URLs only if they **start with `SITE_URL`**
- Otherwise: throws `Invalid redirectTo … for configured SITE_URL`

So `redirectTo: "https://wyml.fantasyhof.com.br/invite/…"` **fails** unless you implement `callbacks.redirect` in `convexAuth({…})` that allowlists `https://*.fantasyhof.com.br` (validate carefully — open-redirect risk). Docs explicitly allow “redirect to a different site” **via that callback** ([server API](https://labs.convex.dev/auth/api_reference/server)).

Current `AuthForm` forces relative `redirectTo` only → post-OAuth land on **apex** path, then the SPA would need a second hop to the League host (and shared storage, or the subdomain still looks signed out).

## Recommended production config (gist)

1. **Convex env:** `SITE_URL=https://fantasyhof.com.br`; leave `CONVEX_SITE_URL` alone; leave `CUSTOM_AUTH_SITE_URL` unset unless Pro custom auth domain; set Google ID/secret.
2. **Google Cloud (Web client):**  
   - Redirect URI: `https://<prod>.convex.site/api/auth/callback/google` (exact).  
   - JS origin: `https://fantasyhof.com.br` (apex login).  
   - Not every League subdomain.
3. **Shared session:** implement `ConvexAuthProvider` `storage` with cookies `Domain=fantasyhof.com.br; Path=/; Secure; SameSite=Lax` (no `HttpOnly`, no `__Host-`). Until then, each host is a separate session.
4. **Cross-host return URL:** add `callbacks.redirect` (and stop collapsing absolute League URLs in the login form) if Invite redeem should finish on `{slug}.fantasyhof.com.br` immediately after OAuth.
5. **One Convex deployment** shared by all hosts (`VITE_CONVEX_URL`).

## Known limitations

| Limitation | Source |
| --- | --- |
| Default session is **not** cookie Domain-shared; `localStorage` is origin-bound | [Security](https://labs.convex.dev/auth/security), [react `storage`](https://labs.convex.dev/auth/api_reference/react) |
| Custom cookie session tokens cannot be `HttpOnly` (JS must read JWT for WebSocket) | [Security](https://labs.convex.dev/auth/security) |
| `__Host-` cookies cannot use `Domain` → cannot share across subdomains | [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#cookie_prefixes) |
| Default `redirectTo` allowlist = `SITE_URL` only; League absolute URLs need `callbacks.redirect` | `redirects.js`, [server API](https://labs.convex.dev/auth/api_reference/server) |
| Google forbids wildcard origins / redirect URIs | [JS origins](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow#origin-validation), [redirect URIs](https://developers.google.com/identity/protocols/oauth2/web-server#uri-validation) |
| OAuth consent may show `*.convex.site` unless Pro `CUSTOM_AUTH_SITE_URL` | [Advanced](https://labs.convex.dev/auth/advanced), [Google guide](https://labs.convex.dev/auth/config/oauth/google) |
| Invalidating a server session does not instantly drop a still-valid JWT until expiry unless app checks session | [Advanced — Session validity](https://labs.convex.dev/auth/advanced) |
| Refresh-token reuse detection: stealing/replaying refresh tokens invalidates the session | [Security](https://labs.convex.dev/auth/security) |

## Checklist implications (for later implementation tickets)

- [ ] Custom `TokenStorage` cookie adapter (`Domain=fantasyhof.com.br`, `SameSite=Lax`, `Secure`, no `HttpOnly` / no `__Host-`)
- [ ] `SITE_URL` → apex; confirm Google redirect URI matches deployment `.site` callback
- [ ] Apex-only Authorized JavaScript origins
- [ ] `callbacks.redirect` allowlist for `https://{slug}.fantasyhof.com.br/…` (and login UI pass-through)
- [ ] Verify: sign in on apex → open `{slug}.fantasyhof.com.br` Invite / archive still authenticated without second Google prompt
