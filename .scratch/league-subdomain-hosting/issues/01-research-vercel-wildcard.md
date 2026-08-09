# Research Vercel wildcard hosting for fantasyhof.com.br

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: research
Status: resolved
Assignee: research-agent

## Question

What does Vercel require to serve one Vite SPA on both `fantasyhof.com.br` and `*.fantasyhof.com.br` (wildcard) — DNS records, dashboard domain setup, TLS, preview vs production limits, whether `Host` reaches the SPA/serverless functions unchanged, and any gotchas for SPA rewrites (`vercel.json`) plus optional `api/*` routes — so we can provision production correctly?

## Answer

**Gist:** Point registrar NS to Vercel (`ns1`/`ns2.vercel-dns.com`), add both `fantasyhof.com.br` and `*.fantasyhof.com.br` on the project; wildcards need Vercel NS for Let’s Encrypt DNS-01. Production domains hit the prod deployment; per-tenant preview URLs on real League hosts are Enterprise-only. Functions get the public hostname via `host` / `x-forwarded-host`; the SPA uses `location.hostname`. Keep SPA rewrites path-based with `/api` excluded; don’t rewrite `/.well-known`.

Full write-up: [research/vercel-wildcard.md](../research/vercel-wildcard.md)

Branch: `research/vercel-wildcard` (`162bb89`)
