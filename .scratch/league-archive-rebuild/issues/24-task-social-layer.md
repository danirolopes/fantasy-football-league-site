# Ship social layer (Claim, profiles, reactions, comments)

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 23, 20, 11, 12, 07

## Question

Execute slice 6 of the implementation sequence ([ticket 08](08-grill-implementation-sequence.md)): Claim prompt UX ([ticket 20](20-grill-claim-prompt-ux.md)), Member profiles, reactions on notable moments, and comments on weeks/Matchups — gated and moderated per [ticket 11](11-grill-moderation-rules.md) / join rules in [ticket 12](12-grill-league-membership-join.md) / Claim model in [ticket 07](07-grill-owner-claim-migration.md).

## Checklist

- [x] Invite Link redeem + first-activation OAuth path (if not already live from plate)
- [x] Blocking Claim modal on League entry (pick or session Skip; Esc=Skip)
- [x] Claim self-serve + League Admin remove; “mine” highlight on Owner wall
- [x] Member profiles (linked from Claim / Owner surfaces as decided)
- [x] Reactions on notable moments (self-toggle)
- [x] Comments on weeks/Matchups; hard-delete (author / League Admin / Platform Admin)

## Answer

Slice 6 shipped:

**Invite Link** — `leagues.inviteToken` + `/invite/$token` redeem; first Google sign-in allowed then membership via redeem; returning Members/active users and Platform Admins unchanged; multi-League (`maxOrganizations: 50`); League Admin rotate/ensure under `/league/:slug/settings`. Plate email-invite path still works for e2e (`pending` still blocks OAuth).

**Claim** — `convex/claims.ts` uniqueness rules; blocking modal on League layout (session Skip / Esc=Skip / no backdrop dismiss); Owners wall Claim/clear + “Mine” highlight.

**Profiles** — `/league/:slug/members/:userId` (name/image + Claimed Owner + League Admin badge); linked from comment authors.

**Social** — Matchup detail route with comments + reactions; week comment threads on season Matchups list; reactions on top-score analytics rows (`momentKey`); Member-gated post/react; hard-delete comments (author / League Admin / Platform Admin); reaction self-toggle only.

Key paths: `convex/inviteLinks.ts`, `convex/claims.ts`, `convex/social.ts`, `client/src/routes/invite/$token.tsx`, `client/src/components/archive/claim-modal.tsx`.
