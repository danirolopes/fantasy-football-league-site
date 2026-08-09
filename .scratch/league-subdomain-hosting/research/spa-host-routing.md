# Research: SPA host-based League routing patterns

Question: Given TanStack Router file routes (current `/league/$leagueSlug/…`) and Vite on Vercel, what viable patterns exist to resolve League from the **hostname** in production while keeping **path-based** `/league/:slug` in local/dev — including how to share one route tree, generate links, and handle redirects from `/league/:slug` on apex — citing official TanStack Router / Vite guidance and any first-party constraints?

Primary sources:

- [TanStack Router — URL Rewrites](https://tanstack.com/router/latest/docs/guide/url-rewrites) (subdomain / multi-tenant patterns, Link + hard navigation, `publicHref`, `basepath` composition)
- [TanStack Router — `RouterOptions`](https://tanstack.com/router/latest/docs/framework/react/api/router/RouterOptionsType) (`rewrite`, `basepath`, `protocolAllowlist`)
- [TanStack Router — Routing Concepts](https://tanstack.com/router/latest/docs/framework/react/routing/routing-concepts) (dynamic `$` params, pathless layouts — and what pathless cannot do)
- [TanStack Router — `redirect`](https://tanstack.com/router/latest/docs/framework/react/api/router/redirectFunction) / [Redirect type](https://tanstack.com/router/latest/docs/framework/react/api/router/RedirectType) (`to` vs external `href`)
- [TanStack Router — Navigation](https://tanstack.com/router/latest/docs/guide/navigation) (client vs server redirects)
- [Vite — Shared Options `base` / `appType`](https://vite.dev/config/shared-options.html) and [Vite — Public Base Path](https://vite.dev/guide/build.html#public-base-path)
- Installed stack: `@tanstack/react-router@1.170.16` → `@tanstack/router-core@1.171.13` exports `rewrite` / `composeRewrites` / `publicHref` (verified in local `node_modules`)
- Repo: `client/src/routes/league/$leagueSlug/…`, `client/src/lib/router.ts` (no rewrite today), `vercel.json` SPA fallback to `index.html`
- Product prefs: [map.md](../map.md) — prod `{slug}.fantasyhof.com.br` without `/league/:slug`; local keeps `/league/:slug`

## Verdict

**Recommended: keep one path-based file route tree (`/league/$leagueSlug/…`) and add a production-only TanStack `rewrite` that maps League hostname ↔ that internal path.** That is first-party supported for exactly this multi-tenant / subdomain use case. Vite’s `base` is the wrong lever for host routing; the SPA only needs the existing host-agnostic `index.html` fallback. Apex `/league/:slug` cutover is best done with an explicit external `redirect({ href })` (and/or edge redirects), not by inventing a second route tree.

## What is / isn’t first-party

| Capability | First-party? | Source |
| ---------- | ------------ | ------ |
| Bidirectional browser URL ↔ internal route URL via `createRouter({ rewrite: { input, output } })` | Yes | [URL Rewrites](https://tanstack.com/router/latest/docs/guide/url-rewrites), [`RouterOptions.rewrite`](https://tanstack.com/router/latest/docs/framework/react/api/router/RouterOptionsType) |
| Documented **subdomain → path** and **multi-tenant** patterns (inject tenant into pathname) | Yes | [URL Rewrites — Patterns 2 & 4](https://tanstack.com/router/latest/docs/guide/url-rewrites) |
| `Link` / `navigate` apply **output** rewrite automatically | Yes | [URL Rewrites — Links and Navigation](https://tanstack.com/router/latest/docs/guide/url-rewrites) |
| Output rewrite that changes **hostname/origin** → `Link` becomes a **hard** full-page navigation | Yes (documented constraint) | [URL Rewrites — Hard Links for Cross-Origin Rewrites](https://tanstack.com/router/latest/docs/guide/url-rewrites) |
| `location.publicHref` for share/canonical (post-output URL) | Yes | [URL Rewrites — publicHref](https://tanstack.com/router/latest/docs/guide/url-rewrites) |
| `basepath` for mounting under a path prefix (composed with custom rewrite) | Yes — **path** base, not host | [URL Rewrites — Interaction with Basepath](https://tanstack.com/router/latest/docs/guide/url-rewrites); [`RouterOptions.basepath`](https://tanstack.com/router/latest/docs/framework/react/api/router/RouterOptionsType) |
| Dynamic route params (`$leagueSlug`) from **path segments** | Yes | [Routing Concepts — Dynamic Route Segments](https://tanstack.com/router/latest/docs/framework/react/routing/routing-concepts) |
| Dynamic params / `$` segments on **pathless** layouts (`_$leagueSlug`) | **No** — pathless layouts do not match URL path segments and “do not support Dynamic Route Segments” | [Routing Concepts — Pathless Layout Routes](https://tanstack.com/router/latest/docs/framework/react/routing/routing-concepts) |
| First-party “params from hostname” API without rewriting into the path | **No** — hostname must be folded into the internal pathname (or handled outside the router param system) | Implied by rewrite guide + pathless constraint |
| External redirect to another origin | Yes — `redirect({ href: 'https://…' })` | [redirect](https://tanstack.com/router/latest/docs/framework/react/api/router/redirectFunction), [Redirect type](https://tanstack.com/router/latest/docs/framework/react/api/router/RedirectType) |
| Vite host-based routing / rewriting Host → path | **No** — `base` is public asset/path prefix; `appType: 'spa'` only enables history fallback to `index.html` | [Vite `base`](https://vite.dev/config/shared-options.html), [Public Base Path](https://vite.dev/guide/build.html#public-base-path) |

## How rewrite fits this product

Official multi-tenant example (abbreviated):

```ts
// Pattern 4 — Multi-tenant Routing (TanStack docs)
rewrite: {
  input: ({ url }) => {
    const parts = url.hostname.split('.')
    if (parts.length >= 3) {
      const tenant = parts[0]
      url.pathname = `/tenant/${tenant}${url.pathname}`
    }
    return url
  },
  output: ({ url }) => {
    const match = url.pathname.match(/^\/tenant\/([^/]+)(.*)$/)
    if (match) {
      const [, tenant, rest] = match
      url.hostname = `${tenant}.app.com`
      url.pathname = rest || '/'
    }
    return url
  },
}
```

Source: [URL Rewrites — Pattern 4](https://tanstack.com/router/latest/docs/guide/url-rewrites).

Mapped to Fantasy HoF standing prefs:

| Browser (prod League host) | Router internal (file routes today) |
| -------------------------- | ----------------------------------- |
| `wyml.fantasyhof.com.br/` | `/league/wyml/` |
| `wyml.fantasyhof.com.br/seasons/2024` | `/league/wyml/seasons/2024` |
| `fantasyhof.com.br/` (apex) | `/` — **no** rewrite inject |
| `localhost:…/league/wyml/seasons` | `/league/wyml/seasons` — rewrite **off** / identity |

Reserve labels (`www`, `app`, `api`, `admin`, `auth`, `mail`, `static`) must not be treated as League slugs (map preference); rewrite `input` should skip them and leave apex/marketing routes alone.

Installed confirmation: `composeRewrites` is re-exported from `@tanstack/react-router`; `RouterOptions.rewrite` and `ParsedLocation.publicHref` exist on `@tanstack/router-core@1.171.13`.

## Vite / SPA hosting constraints (relevant only)

- Vite does **not** resolve League from Host. Deploy one SPA; every host serves the same bundle. Host differentiation is client-side (router rewrite) and/or edge redirects.
- Default `appType: 'spa'` enables SPA fallback so deep links work. This repo already rewrites non-API paths to `/index.html` in `vercel.json` — required for `/seasons/…` on a League subdomain and for `/league/:slug/…` on apex during transition.
- Vite `base` / `import.meta.env.BASE_URL` adjust **asset and public path prefixes**, not hostnames. Do not use Vite `base` to emulate subdomain routing. ([Vite Public Base Path](https://vite.dev/guide/build.html#public-base-path))

## Pattern options (ranked)

### 1. Production `rewrite` + single `/league/$leagueSlug` tree — **best fit**

**Idea:** Leave file routes as they are. In `createRouter`, enable `rewrite` only when `location.hostname` is `*.fantasyhof.com.br` (not apex, not reserved, not localhost).

- **input:** `{slug}.fantasyhof.com.br` + pathname `P` → internal `/league/{slug}` + `P`
- **output:** internal `/league/{slug}` + `P` → hostname `{slug}.fantasyhof.com.br`, pathname `P`
- **Dev:** omit rewrite (or no-op) so URLs stay `/league/:slug`

**Share one route tree:** Yes — generators, `Link to="/league/$leagueSlug/…"`, loaders, and typed params stay unchanged.

**Link generation:** Call sites keep internal `to` + `params`. Output rewrite produces subdomain `href`s in prod. Apex → League and League → apex become **hard navigations** when origin changes ([docs](https://tanstack.com/router/latest/docs/guide/url-rewrites)).

**Canonical / share:** Prefer `location.publicHref` (and full origin) over hand-built paths.

**Apex `/league/:slug` redirects:** On apex only, in `/league/$leagueSlug` `beforeLoad`/`loader`, `throw redirect({ href: \`https://${slug}.fantasyhof.com.br${rest}\` })`. That is the documented external redirect path ([Redirect type](https://tanstack.com/router/latest/docs/framework/react/api/router/RedirectType)). Optional complement: permanent edge redirects (Vercel) for SEO/cold clients — hosting concern, covered by sibling Vercel research, not a Vite API.

**Pros:** Matches official multi-tenant docs; preserves today’s file tree and ADR path model as the *internal* IA; env-gated rewrite matches “host only on deployed fantasyhof.”

**Cons / constraints:** Cross-subdomain links are full reloads; rewrite must carefully exclude reserved hosts and apex; unknown League subdomains still need product handling (map: toast + apex) after route match / data fetch.

### 2. Dual public trees (host-shaped file routes + path tree) — **weak fit**

**Idea:** Add a second surface such as root-level `/seasons/$year` under a pathless group for “subdomain mode,” or build alternate `routeTree`s per env.

**Pros:** Browser paths could mirror file paths without rewrite.

**Cons:** Duplicates layouts/loaders or forces heavy shared modules; pathless layouts **cannot** carry `$leagueSlug` from the URL ([Routing Concepts](https://tanstack.com/router/latest/docs/framework/react/routing/routing-concepts)); League slug would live in ad-hoc context from `window.location.hostname`, losing first-party typed path params. Conflicts with “one tree” goal.

**Rank:** Only if rewrite proves insufficient (unlikely given Pattern 4).

### 3. Hostname → context only (no rewrite; fake / omit `$leagueSlug`) — **poor fit**

**Idea:** Keep `/seasons` as real paths on every host; resolve League via `hostname` in root `beforeLoad` context; stop using `$leagueSlug` in the path.

**Pros:** Cleaner public URLs on subdomain without pathname surgery.

**Cons:** Not a documented TanStack param source; breaks current file routes and typed links; still need a different tree for local `/league/:slug`; apex directory links must hand-build absolute URLs. Effectively reinventing rewrite without the Link/`publicHref` integration.

**Rank:** Avoid for this SPA.

### Not patterns (rejected tools)

- **`basepath` alone:** Strips/adds a path prefix for apps mounted under `/app`; does not map Host → League. ([basepath docs](https://tanstack.com/router/latest/docs/framework/react/api/router/RouterOptionsType))
- **Pathless `_layout` as host adapter:** Useful for shared chrome, **not** for injecting host-derived dynamic segments.
- **Vite `base` / MPA mode:** Asset/path serving concerns, not League host routing.

## Apex `/league/:slug` redirect detail

Two first-party SPA mechanisms (can combine):

1. **External `redirect({ href })`** when the matched host is apex and path is under `/league/$leagueSlug` — strips the `/league/:slug` prefix in the target URL to match map prefs (`/seasons/…` on subdomain). Client-side only until HTML loads; Navigation docs note this is not a substitute for server/edge redirects when you need immediate HTTP-level redirects ([Navigation](https://tanstack.com/router/latest/docs/guide/navigation)).
2. **Rely on output rewrite for *new* links** from the directory so users rarely hit apex `/league/…`; still need (1) or edge rules for bookmarks and old `fantasy.danirolopes.com.br` URLs (map).

`protocolAllowlist` defaults include `https:` — fine for `href` redirects to League subdomains ([RouterOptions](https://tanstack.com/router/latest/docs/framework/react/api/router/RouterOptionsType)).

## Practical wiring sketch (non-normative)

```ts
// client/src/lib/router.ts — conceptual only
const APEX = 'fantasyhof.com.br'
const RESERVED = new Set(['www', 'app', 'api', 'admin', 'auth', 'mail', 'static'])

function leagueRewrite() {
  return {
    input: ({ url }: { url: URL }) => {
      if (!url.hostname.endsWith(`.${APEX}`)) return url
      const sub = url.hostname.slice(0, -(APEX.length + 1))
      if (!sub || sub.includes('.') || RESERVED.has(sub)) return url
      url.pathname = `/league/${sub}${url.pathname === '/' ? '/' : url.pathname}`
      return url
    },
    output: ({ url }: { url: URL }) => {
      const m = url.pathname.match(/^\/league\/([^/]+)(\/.*)?$/)
      if (!m) return url
      const slug = m[1]!
      if (RESERVED.has(slug)) return url
      url.hostname = `${slug}.${APEX}`
      url.pathname = m[2] || '/'
      return url
    },
  }
}

export const router = createRouter({
  routeTree,
  rewrite: import.meta.env.PROD ? leagueRewrite() : undefined,
  // ...
})
```

Gate on real production host detection as needed (preview deployments, etc.) — product detail beyond this research.

## Open items outside this ticket

- Exact edge/Vercel permanent redirects and wildcard DNS/TLS — sibling research (`01-research-vercel-wildcard`)
- Cookie / auth across `.fantasyhof.com.br` — sibling Convex auth research
- Cypress host vs path mode; OG / invite-meta on League hosts — map “Not yet specified”
