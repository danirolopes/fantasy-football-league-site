# Grill how Members join a League

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 11

## Question

Now that comments/reactions require League membership ([ticket 11](11-grill-moderation-rules.md)): how does someone become a Member of a public vs private League in v1 — open join, invite/link, League Admin approval, Platform Admin only — and who grants/revokes the League Admin role (independent of Claim)?

## Answer

**Join path (public and private alike)**
- **Invite Link only** — no open join, no Admin approval queue. Visibility (public/private) is separate from how membership is granted.
- One **reusable** Invite Link per League; League Admin or Platform Admin may **rotate** it. No email-invite pipeline in v1.

**OAuth / activation** (fork from plate; see [`docs/adr/0001-invite-link-membership-and-oauth.md`](../../../docs/adr/0001-invite-link-membership-and-oauth.md))
- First activation: Google sign-in allowed only when redeeming a **valid Invite Link** → creates account + League membership.
- Returning Members sign in **without** a link.
- Joining another League: redeem that League’s Invite Link while already signed in.
- **`PLATFORM_ADMIN_EMAILS`** may sign in without a link; Platform Admin need not be a Member to provision/admin.

**League Admin role**
- **First Member** to join an empty League becomes League Admin automatically.
- After that: **Platform Admin** (any League) and **League Admin** (their League) grant/revoke.
- Cannot leave a League with **zero** League Admins without Platform Admin / promoting a successor first.
- Independent of Claim (unchanged).

**Leave / remove**
- Member may leave; League Admin / Platform Admin may remove a Member.
- Leave or remove clears that Member’s Claim in the League.
- Comments remain; re-join requires the Invite Link again.
- No ban entity (per moderation ticket).
- Leave **UI deferred**; Admin Remove ships in Settings → Members ([ticket 30](30-grill-league-members-settings.md)).

Glossary: Invite Link (+ Member / League Admin / Platform Admin tweaks) in root [`CONTEXT.md`](../../../CONTEXT.md).

