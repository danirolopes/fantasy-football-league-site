# Fantasy HoF

A multi-league product (“Hall of Fame do seu Fantasy”) for browsing fantasy football history, analytics, and light member interactions — starting from Watch Your Mouth League’s NFL Fantasy archive and Sleeper seasons. Public site: `fantasyhof.com.br`; each League at `{slug}.fantasyhof.com.br`.

## Language

**League**:
A tenant fantasy competition that owns seasons, members, visibility, Motto, Invite Link, and synced provider data. Public by default; a League Admin may make it private. Public means anyone may browse the archive and read comments; private means Members-only history (soft name gate for outsiders) and exclusion from the public League directory. Created only by Platform Admin provisioning in v1 — provisioning must create both the tenancy Organization and the League product record; an Organization alone is not a League. Shares the Organization’s tenancy boundary from the app template, but is not the same thing as that Organization.
_Avoid_: Company, tenant (except when discussing the template machinery); treating Organization and League as interchangeable names for one create step; unlisted (private is not “secret URL, open content”)

**Motto**:
The League's tagline, shown under the League name on the archive home hero. Optional — when unset, the archive shows the default tagline ("The chronicle of champions — each title a chapter."). Edited by a League Admin in League settings, together with the League name; the slug never changes, so links keep working.
_Avoid_: Description, subtitle, bio

**Member**:
A signed-in user who belongs to one or more Leagues. Membership is gained only by redeeming an Invite Link; membership alone is enough to comment and react in that League; Claim is optional and only marks which Owner is “mine.” A Member may belong to multiple Leagues.
_Avoid_: User (except auth/identity plumbing), account

**Owner**:
The person identity that accumulates career history inside a League across seasons (team names may change; the Owner persists). Exists from imported Provider history even before anyone signs in. Import may create one Owner per Provider season slot; a League Admin merges Owners that are the same person (within a Provider or across Providers). Provider-native IDs are never auto-matched by name or id.
_Avoid_: Manager, coach, player (ambiguous with NFL athletes); provisional owner (same entity — just not yet merged)

**Claim**:
The link that binds a Member to one Owner inside a League for “mine” identity (career highlighting, profile linkage). It does not gate comments, reactions, or League Admin. A Member may self-claim an unclaimed Owner. Only a League Admin or Platform Admin may clear a Claim — the Member cannot clear their own. Leaving or being removed from a League clears that Member’s Claim in that League. At most one Claim per Member per League, and at most one Claiming Member per Owner in that League. History and analytics show Owners with or without a Claim.
_Avoid_: Link, bind, verify (alone)

**Team**:
A season-scoped franchise name/logo for an Owner in a given Season, including that Season’s regular-season record/standing and final placement.
_Avoid_: Franchise (unless we later need a cross-season brand distinct from Owner)

**Season**:
One competition year within a League (regular season, playoffs, draft, standings). Exactly one Season per League per year; each Season is sourced from exactly one Provider (a League’s years may switch Provider over time, but two Providers never share the same year).
_Avoid_: Year (alone), campaign

**Matchup**:
One head-to-head contest between two Teams in a Season week (or playoff round). The two sides are peers (not a winner/loser orientation); who won, tied, or is incomplete is derived from scores and completeness rules, not from how the Matchup is stored or imported. A **completed** Matchup has real scores on both sides (empty/forfeit-zero sides do not count); incomplete Matchups may still appear on a Season schedule but do not count toward records or analytics.
_Avoid_: Game (ambiguous with NFL games), fixture

**Provider**:
An external fantasy platform that supplies League history — NFL Fantasy (legacy import), Sleeper (import + weekly sync), or ESPN (history import only; no weekly sync).
_Avoid_: Source, platform (overloaded)

**Platform Admin**:
The operator who provisions Leagues and has cross-league admin power. Bootstrapped via email allowlist; may sign in without an Invite Link and may browse and administer any League (including private) without being a Member.
_Avoid_: Superuser, root

**League Admin**:
A Member with an explicit admin role inside one League (League identity — name and Motto, visibility, Invite Link, member management, provider connection, comment moderation). Independent of Claim — holding or losing a Claim does not grant or remove League Admin. The first Member to join an empty League becomes League Admin automatically; afterward Platform Admin and League Admins grant or revoke the role.
_Avoid_: Commissioner (unless we later adopt it as the product term)

**Invite Link**:
The reusable shareable URL token for one League that, when redeemed, makes the signed-in Google user a Member of that League (and creates their account on first activation). On the public site the Invite lives on the League host (`{slug}.fantasyhof.com.br/invite/…`); the token is the capability, and the League slug never appears in the Invite path. League Admin or Platform Admin may rotate it; there is no open join and no email-invite pipeline in v1.
_Avoid_: Open join, invitation email, magic link (as a separate mechanism)
