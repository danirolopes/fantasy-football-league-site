# Grill League Members list in Settings (Admin Claim clear)

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 12, 20, 25

## Question

Where does League Admin manage Members and Claims — Settings Members list vs Owners wall unclaim chrome — and can a Member clear their own Claim?

## Answer

**Settings → Members** (League Admin / Platform Admin only)
- List: display name, email, role, Claimed Owner (or “No Claim”).
- Actions: promote/demote League Admin (zero-Admin guard; Platform Admin may override), **Clear Claim**, **Remove Member** (Claim cleared). Self-target allowed with the same guards.

**Owners wall**
- Keep per-Owner **Claim** for Members with no Claim.
- Remove **Clear my Claim** and admin **Remove Claim**. Merge copy points at Settings → Members.

**Domain**
- Member cannot clear own Claim (API: `clearMyClaim` removed; Admin uses `clearMemberClaim` / `removeClaim`).
- Leave or Admin Remove clears Claim (leave **UI deferred**).
- Glossary updated in root [`CONTEXT.md`](../../../CONTEXT.md); ADR [`0007`](../../../docs/adr/0007-claim-prompt-on-league-entry.md) revised.

## Comments

- Implemented in the same pass as this grill (`leagueMembers.*`, Settings Members panel, Owners cleanup).
