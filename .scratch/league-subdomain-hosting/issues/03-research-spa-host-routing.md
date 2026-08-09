# Research SPA host-based League routing patterns

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: research
Status: resolved

## Question

Given TanStack Router file routes (current `/league/$leagueSlug/…`) and Vite on Vercel, what viable patterns exist to resolve League from the **hostname** in production while keeping **path-based** `/league/:slug` in local/dev — including how to share one route tree, generate links, and handle redirects from `/league/:slug` on apex — citing official TanStack Router / Vite guidance and any first-party constraints?

## Answer

**Keep one `/league/$leagueSlug` file tree; enable TanStack Router’s first-party `rewrite` in prod** so `{slug}.fantasyhof.com.br/…` maps to `/league/{slug}/…` (and reverse on output for `Link`/`navigate`). Dev leaves rewrite off. Apex `/league/:slug` → subdomain via `redirect({ href })` (plus optional edge redirects). Vite `base` is not for host routing—only SPA `index.html` fallback.

Findings: [spa-host-routing.md](../research/spa-host-routing.md)

Branch: `research/spa-host-routing` (`846cdd2`)
