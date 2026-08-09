# Documentation

Guides for forked B2B startups using this template. Domain vocabulary in [AGENTS.md](../AGENTS.md); hard-to-reverse decisions in [adr/](./adr/).

## Guides

| Guide                                              | Audience               | Contents                                                               |
| -------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------- |
| [architecture.md](./architecture.md)               | Developers, AI agents  | Backend modules, routes, auth and permission model                     |
| [frontend.md](./frontend.md)                       | Developers, AI agents  | shadcn/ui, forms, toast, UI conventions for this template              |
| [onboarding.md](./onboarding.md)                   | Product, developers    | Provisioning, invitations, OAuth gates, lifecycle states               |
| [environment.md](./environment.md)                 | Ops, developers        | Convex and Vite env vars, emulators, production                        |
| [customization.md](./customization.md)             | Fork owners            | Checklist after remixing the template                                  |
| [updating-downstream.md](./updating-downstream.md) | Fork owners, AI agents | Port template changes into downstream apps; `.convexplate-last-commit` |
| [testing.md](./testing.md)                         | CI, developers         | E2E setup and when to run tests                                        |

## For AI assistants

- [AGENTS.md](../AGENTS.md) — orientation and agent-skill wiring
- [frontend.md](./frontend.md) — shadcn/ui, forms, and UI conventions (bridge for the shadcn skill)
- [updating-downstream.md](./updating-downstream.md) — port template changes; skill: [update-downstream](../.agents/skills/update-downstream/SKILL.md)
- [agents/domain.md](./agents/domain.md) — how to read AGENTS.md vocabulary and ADRs
- [agents/issue-tracker.md](./agents/issue-tracker.md) — GitHub Issues conventions
- [agents/triage-labels.md](./agents/triage-labels.md) — triage label vocabulary

## Architectural decisions

| ADR                                                                                         | Topic                                                       |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [0001 Invite Link membership and OAuth](./adr/0001-invite-link-membership-and-oauth.md)     | Google OAuth + League Invite Link activation                |
| [0002 Public / private League browse](./adr/0002-public-private-league-browse.md)           | Visibility, directory, soft gate                            |
| [0003 Information architecture](./adr/0003-information-architecture.md)                     | `/` vs `/league/:slug`, nav, analytics hub                  |
| [0004 B2B tenancy and platform admin](./adr/0004-b2b-tenancy-and-platform-admin.md)         | Organizations, onboarding, authz (plate machinery)          |
| [0005 Yjs collab and org-scoped presence](./adr/0005-yjs-collab-and-org-scoped-presence.md) | RichText collab, presence                                   |
| [0006 Analytics metric definitions](./adr/0006-analytics-metric-definitions.md)             | Campaign/luck/all-time/placement points/top-10/H2H formulas |
| [0007 Claim prompt on League entry](./adr/0007-claim-prompt-on-league-entry.md)             | Blocking Claim modal, session Skip, admin-only clear        |
| [0008 Archive Season import write path](./adr/0008-archive-season-import-write-path.md)     | Import Matchup, Teardown + Writer seams, Provider policies  |
| [0009 League subdomain routing](./adr/0009-league-subdomain-routing.md)                     | `{slug}.fantasyhof.com.br`, rewrite, helpers, Invite OG     |

## Also see

- [SETUP.md](../SETUP.md) — first-run local and Vercel setup
- [convex/README.md](../convex/README.md) — where to add Convex functions
- [cypress/README.md](../cypress/README.md) — Cypress personas and specs
