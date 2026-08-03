# Interface, UX flow, and writing polish pass

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by:

## Question

With the destination bar already met ([Polish pass to destination bar](25-task-polish-destination.md)), execute a focused interface pass across primary product and League archive flows: improve UI craft, page flow, and user-facing writing (en source + PT-BR voice alignment) using better-interface / better-writing / better-ui — test each primary flow, fix ranked findings, and leave empty/loading/error and mobile states coherent.

## Checklist

- [x] Recon stack + primary routes; walk product home, League chrome, Seasons/Matchup/Draft, Owners/career, Analytics hub + boards, Claim, Invite, Settings, auth
- [x] Consolidate better-interface findings (a11y, layout, writing, type, color, UI) capped per full mode
- [x] Implement HIGH/MEDIUM fixes; keep visual language (champion-chronicle, WYML tokens, Fantasy HoF)
- [x] Re-verify touched flows (dev smoke + relevant checks); refresh PT-BR keys if copy changed
- [x] Record what shipped vs deferred to fog

## Answer

Interface polish pass shipped across product home, auth loading, League chrome, archive chapters, Matchup lineups, social controls, Invite, and Settings.

### Scope and Coverage (better-interface, full)

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| Accessibility | Auth loading, League switcher, reaction buttons, gated blanks | 3 findings fixed |
| Layout | Empty/gated dead-ends, private gate CTAs, directory during redirect | 4 findings fixed |
| Writing | Title line, Claim helper, Invite/Settings CTAs, empty-state next steps | 5 findings fixed |
| Typography | Existing archive type scale preserved | Clear |
| Colors | Existing HoF / league tokens preserved | Clear |
| UI | Bare `transition` → `transition-colors`; press scale on primary CTAs | 2 findings fixed |

### What shipped

- Auth bootstrap shows spinner + “Loading…” (no blank screen)
- Gated analytics / season / seasons index use `ArchiveUnavailable` + Browse CTA (no `return null`)
- Lineups show “Empty slot” / PT “Vaga vazia” instead of `--none--`
- Reaction buttons: named `aria-label`, `aria-pressed`, larger hit area
- League switcher: `aria-label` “Switch League”, Escape + outside click close
- Copy: Champions (was Title line); Continue with Google alignment; Claim / private / Settings invite wording; empty states with next actions
- Product home: “Opening your League…” vs directory load; zero-membership Invite hint; public-empty guidance
- Matchup not-found: Back to Season
- Comment placeholders via `t()`
- PT-BR refreshed (`pnpm translate` → 192 keys)

### Deferred to fog

- Toast strings still English
- Provider filter labels (`All` / `NFL Fantasy` / `Sleeper`) not in GT
- Claim modal blur/block behavior (locked by [Grill Claim-prompt UX on League entry](20-grill-claim-prompt-ux.md))
- Brand tagline remains Portuguese source string by design
- Nested shadcn `rounded-md` inside square archive chrome
- Scroll-hint affordances for horizontal nav / year tabs

### Verification

- `pnpm run typecheck:all` green
- `pnpm run translate:check` — 192 keys
- HTTP 200: `/`, `/login`, `/league/watch-your-mouth`, seasons, owners, analytics, invite, sample matchup
- Interactive browser walk **Not verified** (no browser harness in session); keyboard Claim/Switcher paths validated in code

### Verdict

Needs changes deferred items remain LOW/MEDIUM polish only — destination flows no longer blank, mislabel, or dead-end on the ranked HIGH/MEDIUM set. Ticket closed for this pass.
