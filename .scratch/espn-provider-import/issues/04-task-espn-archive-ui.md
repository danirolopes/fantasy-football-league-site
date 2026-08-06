# Surface ESPN in archive and analytics UI

Part of: [Add ESPN as a first-class Provider (import)](../map.md)

Type: task
Status: resolved
Blocked by: 03

## Question

Once ESPN Seasons exist in Convex for `esportes-americanos` (and any League with `espn` years), make the archive and analytics UI treat `espn` as a first-class Provider: era labels, season chapter chips, analytics Provider filter option, and PT-BR/en copy — so a League with `espn` among its Providers reads correctly without broken unions or missing filter values.

## Answer

Shipped with [Ship ESPN Provider schema and import pipeline](03-task-espn-provider-import.md) (commit `2fc2b66`). Verified this session — no further UI gaps for archive/analytics.

- **Unions / filters:** `ArchiveProvider` + `AnalyticsProviderFilter` include `espn`; analytics search validates it; `ProviderFilter` offers All / NFL Fantasy / Sleeper / ESPN in switched Leagues.
- **Era labels:** `providerEraLabel('espn')` → `ESPN era` (home timeline + Owner career via `withEraDividers`).
- **Season / Team chips:** season chapter + team season show ESPN chip + tooltip when `switchedLeague`.
- **Backend analytics:** `convex/analytics.ts` + metrics accept `espn` via `providerValidator`.
- **Copy:** English Provider labels match existing brand-name pattern (NFL Fantasy / Sleeper / ESPN); `CONTEXT.md` **Provider** already includes ESPN. Single-Provider `esportes-americanos` correctly hides switch chrome until a second Provider appears.
- **Typecheck:** `pnpm run typecheck` clean.
