# Grill Claim-prompt UX on League entry

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 14, 07

## Question

When a Member opens a League they belong to with no Claim, how should the Claim prompt appear — modal vs banner (or other), dismissible vs required before browse — and does the choice differ for first join vs later visits?

## Answer

**Gate:** Modal over the League archive that **blocks browse** until the Member **Claims** an unclaimed Owner **in the modal** or **explicitly Skips**. Same modal for first join (incl. post–Invite redeem) and later visits — no special first-join variant.

**Scope:** Fires for Members of that League with no Claim on **any** `/league/:slug…` archive route (not only Home). Not in the account menu (IA unchanged).

**Skip:** Counts for the **browser session** only; navigating within the League after Skip does not re-prompt; a new session re-shows the modal. Esc = Skip; backdrop click does **not** dismiss; no unlabeled close that isn’t Skip.

**Later Claim:** Owners wall remains available to Claim/clear after Skip. Claim still does not gate comments/reactions once they’ve Skipped (or Claimed).

ADR: [`docs/adr/0007-claim-prompt-on-league-entry.md`](../../../docs/adr/0007-claim-prompt-on-league-entry.md).
