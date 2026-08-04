# Agent orientation

**Fantasy HoF** — multi-league fantasy archive on a convexplate downstream (Convex + React). Product language lives in [CONTEXT.md](./CONTEXT.md). A League shares the Organization tenancy boundary from the plate, but Organization alone is not a League.

## First tasks

1. Run setup — see [SETUP.md](./SETUP.md) (`pnpm run setup`, then `pnpm run dev:all` locally).
2. Prefer [CONTEXT.md](./CONTEXT.md) for domain terms (League, Owner, Claim, Provider, …).
3. Follow [docs/customization.md](./docs/customization.md) for production env; demo todos were removed from this fork.

## Domain vocabulary

Use product terms from [CONTEXT.md](./CONTEXT.md) in issue titles, plans, and user-facing copy. Plate machinery still uses Organization / Member / Platform Admin under the hood:

| Plate term         | Fantasy HoF meaning                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------- |
| **Organization**   | Tenancy boundary for a **League** (provisioning must also create the League product record) |
| **User**           | Person identified by email; linked to Google OAuth at activation                            |
| **Member**         | Membership in a League with a role                                                          |
| **Platform Admin** | Operator with cross-League access via allowlist + global authz                              |
| **Invitation**     | Plate email invite path (product v1 uses **Invite Link** instead)                           |

Read [docs/adr/](./docs/adr/) and [CONTEXT.md](./CONTEXT.md) before changing tenancy, onboarding, or platform admin behavior.

## Documentation map

| Doc                                                                                  | Purpose                                                       |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| [CONTEXT.md](./CONTEXT.md)                                                           | Product glossary                                              |
| [docs/README.md](./docs/README.md)                                                   | Full documentation index                                      |
| [docs/architecture.md](./docs/architecture.md)                                       | Modules, routes, auth model                                   |
| [docs/updating-downstream.md](./docs/updating-downstream.md)                         | Port convexplate updates; maintain `.convexplate-last-commit` |
| [docs/adr/](./docs/adr/)                                                             | Architectural decisions                                       |
| [cypress/README.md](./cypress/README.md)                                             | E2E test harness                                              |
| [`.scratch/league-archive-rebuild/map.md`](./.scratch/league-archive-rebuild/map.md) | Wayfinder map for the rebuild                                 |

Bundled agent skills live in [`.agents/skills/`](./.agents/skills/).

## Conventions for agents

- Prefer extending existing `convex/lib/*` helpers over duplicating provisioning or auth logic.
- Read ADRs + CONTEXT before changing tenancy, onboarding, or platform admin behavior.
- **UI / shadcn**: read [docs/frontend.md](./docs/frontend.md) and the [shadcn skill](./.agents/skills/shadcn/SKILL.md) before UI work. Use `@/components/ui/*` primitives, sonner for toast, TanStack Form + shared Zod schemas for forms.
- **Updating from convexplate**: use the [update-downstream skill](./.agents/skills/update-downstream/SKILL.md) and [docs/updating-downstream.md](./docs/updating-downstream.md). Read `.convexplate-last-commit` as the baseline.

## Agent skills

### Issue tracker

Local markdown issues under `.scratch/` (see [docs/agents/issue-tracker.md](./docs/agents/issue-tracker.md) if present; wayfinder map is authoritative for the rebuild).

### Triage labels

Canonical triage role → label mapping. See [docs/agents/triage-labels.md](./docs/agents/triage-labels.md).

### Domain docs

[CONTEXT.md](./CONTEXT.md) + [docs/adr/](./docs/adr/).

### Downstream updates

Port convexplate with [/update-downstream](./.agents/skills/update-downstream/SKILL.md). See [docs/updating-downstream.md](./docs/updating-downstream.md).
