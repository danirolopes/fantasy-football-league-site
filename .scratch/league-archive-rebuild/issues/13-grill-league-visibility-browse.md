# Grill public vs private League browse access

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 12

## Question

Membership is Invite-Link-only ([ticket 12](12-grill-league-membership-join.md)), and Leagues are public by default with optional privatize — but what may a signed-out visitor or a signed-in non-Member **browse** on a public vs private League in v1 (home, seasons, standings, careers, Matchups, comments)? Is “private” hide-from-discovery, members-only history, or something else?

## Answer

**Meaning of private**
- **Private = Members-only history**, not “unlisted but readable by URL.”
- **Public** (default): anyone (signed-out or signed-in non-Member) may browse home, seasons, standings, Owner careers, Matchups, analytics, and draft browse.
- **Private**: those surfaces are Members-only. Direct URLs hit a **soft gate** (League name + private/Members-only copy + Invite Link path) — not a silent 404. No history/analytics/comments leak.
- **Platform Admin** bypasses the gate (browse + admin without membership).

**Comments / reactions**
- **Public League:** anyone may **read** comments and see reaction counts; **post/toggle** remains Members-only ([ticket 11](11-grill-moderation-rules.md)).
- **Private League:** comments/reactions are Members-only for both read and write.

**Discovery**
- Minimal **public League directory** (name → League home). **Private** Leagues never appear. Reach private via Invite Link or gated direct URL. Platform Admin sees all in admin surfaces. No search/tags/featured chrome in v1.

**Profiles**
- **Owner career pages** follow the archive rule (public on public; gated on private).
- No separate private Member dossier in v1 — comment author / Claimed “mine” shows display name + optional Claimed Owner only, readable wherever those surfaces are.

ADR: [`docs/adr/0002-public-private-league-browse.md`](../../../docs/adr/0002-public-private-league-browse.md). Glossary: League + Platform Admin in root [`CONTEXT.md`](../../../CONTEXT.md).
