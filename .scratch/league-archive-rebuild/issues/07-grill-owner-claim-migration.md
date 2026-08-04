# Grill Owner linking and Claim migration for Watch Your Mouth

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 06

## Question

How do we migrate Watch Your Mouth’s NFL Fantasy Owners and later Sleeper rosters onto stable Owners, and what admin workflow creates Claims when Members join — one-time map format, who edits it, and rules for collisions/duplicates?

## Answer

Owner identity and Claims for Watch Your Mouth (and the product pattern generally):

**Import → then link in Convex (no `data/` identity map)**
- Import lands Teams (and history) first. Owner stitching is an in-app League Admin workflow stored in Convex — not a checked-in map under `data/`.

**Owner creation / merge**
- **NFL Fantasy:** create one Owner + Team per imported season slot (`ownerName` from that year). League Admin **merges** Owners that are the same person (moves Teams + OwnerProviderRefs onto the survivor; deletes the loser).
- **Sleeper:** one Owner per stable Sleeper `user_id` across seasons (Teams attach automatically). NFL ↔ Sleeper sameness uses the **same merge**. Ignore Sleeper `co_owners` in v1 (primary `owner_id` only).
- **Who:** League Admin and Platform Admin. **No undo in v1.** Admin may rename the survivor Owner after merge.

**Claims**
- Member **self-claims** any unclaimed Owner in the League. Only League Admin / Platform Admin may clear a Claim (Settings → Members); Member cannot clear their own.
- Uniqueness unchanged: one Claim per Member per League; one Claiming Member per Owner.

**Collisions**
- Claim already-claimed Owner → reject.
- Member already has a Claim in that League → reject until existing Claim cleared.
- Merge with exactly one Claimed Owner → Claim moves to survivor.
- Merge when **both** have Claims → **block** until Admin removes one.
- Merge with neither Claimed → allowed.

## Comments

- **2026-08-02** — [Grill comment/reaction moderation and abuse rules](11-grill-moderation-rules.md) refined Claim: it is “mine” identity only and does **not** gate comments, reactions, or League Admin. Self-claim / Admin-remove Claim rules above still stand.
- **2026-08-03** — [Grill League Members list in Settings](30-grill-league-members-settings.md): Member self-clear removed; Admin clears Claims from Settings → Members only.
