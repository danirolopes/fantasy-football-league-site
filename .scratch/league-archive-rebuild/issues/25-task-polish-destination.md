# Polish pass to destination bar

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 24

## Question

Execute slice 7 of the implementation sequence ([ticket 08](08-grill-implementation-sequence.md)): final polish so the working site meets the map Destination — visual/copy QA across archive + social surfaces, empty/error states, mobile layout, Invite Link / Claim / comment flows feel finished, and any remaining destination-bar gaps from earlier slices are closed (not a feature dump — see fog for Owner-merge UI, draft browse, GT CI, production secrets).

## Checklist

- [x] Visual + copy QA on League home, seasons/matchups, Owners, analytics, Claim modal, Invite redeem
- [x] Empty / loading / error states for social + archive edges
- [x] Mobile pass on primary archive routes
- [x] Smoke the Invite Link → Claim → comment/react path end-to-end
- [x] Close remaining destination-bar gaps uncovered during polish (file follow-ups if out of slice)

## Answer

Slice 7 shipped; destination bar met for the working Fantasy HoF archive.

**Destination chrome**
- Public product home at `/` (brand + pitch + public League directory); `/?directory=1` skips Member auto-redirect
- Members with ≥1 League redirect to last-visited (localStorage) else oldest membership
- League chrome: League switcher (Your Leagues + Browse public), Sign in/out, locale; Settings demoted to admin-only secondary nav; scrollable primary nav

**Admin / membership polish**
- Full Owners wall via `listLeagueOwners` (not current-Season-only)
- League Admin Claim remove on Owners wall; visibility public/private in Settings
- Private soft gate: Sign in CTA + Invite Link hint
- Claim prompt skipped when there are no unclaimed Owners

**Empty / loading / error**
- Home, Seasons, Owners, analytics tables, comments, reactions skeleton; gated routes show soft copy instead of blank chrome
- Blowouts/margins deep-link to Matchup; standings/champions link to Owner careers
- HoF-styled 404; auth pitch aligned to product line

**E2E**
- Seed creates League rows for e2e orgs; shell / auth / tenant / switcher specs updated for archive chrome
- `typecheck:all` green; focused Cypress specs above passing

**Left in fog (not this slice):** GT translate/CI, production secrets/`VITE_GT_*`, League Admin Owner-merge UI, draft browse pages.
