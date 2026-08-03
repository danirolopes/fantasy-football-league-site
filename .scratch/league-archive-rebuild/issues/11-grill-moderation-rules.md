# Grill comment/reaction moderation and abuse rules

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by:

## Question

Before the social layer slice ([ticket 08](08-grill-implementation-sequence.md), slice 6): what moderation do comments and reactions need in v1 — can League Admins remove comments, can authors delete their own, is there reporting, any rate limiting or profanity filtering, and what happens to a Member who abuses a League (League-level ban? Platform-level?)?

## Answer

**Who may interact**
- Any **League Member** may post comments and reactions. **Claim is not required** and remove-Claim does not strip interact rights.

**Comments**
- **Hard-delete** only; **no edit** after post.
- Deleters: **Author + League Admin + Platform Admin**.

**Reactions**
- **Author toggle only** (remove own reaction). No Admin remove-reaction UI in v1.

**Not in v1**
- No report queue, rate limits, profanity filter, mute, or ban entities.
- Abuse toolkit = delete the offending comment(s). No extra enforcement model beyond existing membership/role tools.

**Domain correction (Claim)**
- **Claim** = Owner identity / “mine” only.
- **League Admin** = explicit role on membership, independent of Claim.
- Glossary updated in root [`CONTEXT.md`](../../../CONTEXT.md).
