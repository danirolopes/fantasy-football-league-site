# Execute fantasyhof.com.br production cutover

Part of: [Host every League on `{slug}.fantasyhof.com.br`](../map.md)

Type: task
Status: open
Blocked by: 06, 07, 08, 09

## Question

Run the cutover window from [Grill fantasyhof.com.br production cutover](06-grill-production-cutover.md): after phase-1 code is live and smoked on `fantasyhof.com.br`, flip Convex `SITE_URL` + Vercel `PUBLIC_APP_URL` to `https://fantasyhof.com.br`, add Google Authorized JavaScript origin for the apex, enable permanent 308s from `fantasy.danirolopes.com.br` to the matching fantasyhof URL, pass the eight-point done checklist, then remove the old Google JS origin. Forward-only; leave the old host as indefinite redirects. Update `docs/environment.md` / `docs/customization.md` if production URL examples still cite the old host.

## Checklist (HITL)

- [ ] Confirm phase-1 deploy smoked on `fantasyhof.com.br` (rewrite, helpers, cookie session, Invite host URLs)
- [ ] Set Convex production `SITE_URL=https://fantasyhof.com.br`
- [ ] Set Vercel `PUBLIC_APP_URL=https://fantasyhof.com.br` (if used)
- [ ] Add Google JS origin `https://fantasyhof.com.br` (keep old origin until checklist passes)
- [ ] Enable old-host → fantasyhof 308 redirects (apex + `/league/:slug…` → League host)
- [ ] Pass eight-point done checklist from ticket 06 Answer
- [ ] Remove old Google JS origin for `fantasy.danirolopes.com.br`
- [ ] Record in Answer: exact env values flipped, redirect rules, checklist results (no secrets)
