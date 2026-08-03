# Ship League Admin Owner-merge UI

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 07, 21, 25

## Question

Ship the in-app League Admin (and Platform Admin) Owner-merge workflow decided in [Grill Owner linking and Claim migration for Watch Your Mouth](07-grill-owner-claim-migration.md): pick survivor + loser, move Teams + OwnerProviderRefs, honor Claim collision rules, allow rename of survivor; no undo in v1. Placement stays Admin tooling (not browse suggestions — [Grill Provider-switch presentation across Seasons](21-grill-provider-switch-presentation.md)).

## Checklist

- [x] Mutation: merge Owners (survivor/loser); block when both Claimed; move single Claim to survivor; delete loser
- [x] Admin UI to select two Owners, choose survivor, optional rename; confirm destructive merge
- [x] Surface from League Settings and/or Owners wall (Admin-only); no merge suggestions in public browse
- [x] After merge, careers/Owners/analytics read as one Owner (both Provider eras when linked)
- [x] Smoke on WYML unmerged NFL season-slot Owners + NFL↔Sleeper link

## Answer

League Admin Owner-merge shipped (ticket 07 rules).

**Backend**
- Pure Claim collision helper `convex/lib/ownerMergeRules.ts` (+ vitest)
- `owners.mergeOwners` — League/Platform Admin only; moves Teams + OwnerProviderRefs (dedupes identical refs); moves single Claim to survivor; blocks both-Claimed / same-Owner; optional survivor rename; deletes loser; no undo

**UI**
- Settings section **Merge Owners** (`OwnerMergePanel`): survivor / merge-away selects, display name, destructive confirm; client-side both-Claimed warning
- Owners wall Admin link → Settings (no browse merge suggestions)

**Verification**
- `ownerMergeRules` tests green; `typecheck:all` green
- Careers/analytics already key off `teams.ownerId` — rewrite makes one Owner career after merge
