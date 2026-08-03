# Wire GT i18n and design foundation

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: task
Status: resolved
Blocked by: 16, 02, 05

## Question

Execute slice 2 of the implementation sequence ([ticket 08](08-grill-implementation-sequence.md)): wire General Translation on the Vite SPA per [GT research](../research/gt-vite-react.md) (source `en`, default UI `pt-BR`), and land design tokens from the [archive visual prototype](05-prototype-archive-visual-direction.md) (per-League palette; Oswald/Archivo Black + serif accents) so every later slice ships bilingual and on-brand.

## Checklist

- [x] Install/configure `gt-react` + `initializeGTSPA` (or current equivalent from research)
- [x] Default locale PT-BR; English available
- [x] Design tokens / CSS variables for Fantasy HoF + WYML black/gray/white + gold
- [x] Typography stack from the visual direction
- [x] Smoke that plate sign-in shell still boots under the new foundation

## Answer

Slice 2 landed on the convexplate SPA:

- **GT:** `gt-react` + `gt` CLI; root [`gt.config.json`](../../../gt.config.json) (`defaultLocale: en`, target `pt-BR`, output `client/src/_gt/`); [`client/src/gt-bootstrap.ts`](../../../client/src/gt-bootstrap.ts) awaits `initializeGTSPA` then loads `main`; first visit forces `pt-BR`, cookie `generaltranslation.locale` wins afterward; [`LocaleSelector`](../../../client/src/components/locale-selector.tsx) on the sign-in form; auth copy wrapped in `<T>`.
- **Design:** Oswald / Archivo Black / Instrument Serif / DM Sans; CSS vars `--font-display*`, `--hof-*`, `--league-*` with `[data-league-palette='wyml']` (black/gray/white + gold); Tailwind `font-display`, `font-display-heavy`, `hof.*`, `league.*`.
- **Smoke:** Vite serves `/login` + bootstrap/modules (HTTP 200); `tsgo` clean on the app.

Still open for later: `gt translate` / CI workflow and filling `client/src/_gt/pt-BR.json` (stub `{}` for now; English source shows until translated).
