# Research: General Translation (gt) with Vite + React

Question: How do we integrate [General Translation (gt)](https://github.com/generaltranslation/gt) into a Vite + React app like convexplate so UI defaults to PT-BR with English as a selectable locale — packages, setup, runtime locale switching, and any constraints vs Next-oriented docs?

Date: 2026-08-02  
Primary sources: official docs at [generaltranslation.com/docs](https://generaltranslation.com/docs), [generaltranslation/gt](https://github.com/generaltranslation/gt) README / packages / `examples/vite-spa`.

## Verdict

For a **Vite + React SPA** (convexplate: Vite + TanStack Router, not TanStack Start / Next.js), use **`gt-react` + `gt` CLI**, initialize with **`initializeGTSPA`** in the browser entry **before** rendering, keep translations under **`src/_gt/`**, and switch locales with **`LocaleSelector` / `useSetLocale`** (cookie `generaltranslation.locale` + full reload). Write UI source strings in **English** (`defaultLocale: "en"`) and treat **`pt-BR` as a target locale**; do **not** follow Next.js (`gt-next` / `withGTConfig`) or experimental `gt-tanstack-start` paths.

## Packages

| Package | Role |
| --- | --- |
| `gt-react` | Runtime i18n for React SPAs and SSR React ([overview](https://generaltranslation.com/en-US/docs/react/overview); [package README](https://github.com/generaltranslation/gt/blob/main/packages/react/README.md)) |
| `gt` (dev) | CLI: `gt init` / `gt auth` / `gt translate` ([CLI README](https://github.com/generaltranslation/gt/blob/main/packages/cli/README.md)) |
| `@generaltranslation/compiler` (dev, optional for DX) | Vite/webpack/Rollup plugins; SPA **dev hot-reload** translations ([developing SPA translations](https://generaltranslation.com/en-US/docs/react/guides/developing-spa-translations)) |

Monorepo also lists `gt-next`, `gt-tanstack-start`, `gt-i18n`, `generaltranslation` (core), etc. ([root README packages table](https://github.com/generaltranslation/gt/blob/main/README.md)). Official FAQ: use **`gt-react` for React apps** and **`gt-next` for Next.js** ([docs introduction](https://generaltranslation.com/en-US/docs)).

**Not for convexplate:**

- **`gt-next`** — Next plugin/middleware model ([overview](https://generaltranslation.com/en-US/docs/react/overview)).
- **`gt-tanstack-start`** — for **TanStack Start** SSR; docs mark it **experimental / not production-ready**. convexplate uses **Vite + `@tanstack/react-router`**, not Start ([TanStack Start quickstart](https://generaltranslation.com/en-US/docs/react/tanstack-start-quickstart); convexplate `package.json` has `vite` + `@tanstack/react-router`, no `@tanstack/react-start`).

## Setup (Vite SPA)

Follow the [React SPA Quickstart](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart) (Vite called out explicitly). Official example: [`examples/vite-spa`](https://github.com/generaltranslation/gt/tree/main/examples/vite-spa).

### 1. Install

```bash
npm i gt-react
npm i -D gt
# optional for on-demand / hot-reload in dev:
npm i -D @generaltranslation/compiler
```

([SPA quickstart §1](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart); [gt-react README](https://github.com/generaltranslation/gt/blob/main/packages/react/README.md))

Or wizard: `npx gt@latest` / `npx gt init` ([root README](https://github.com/generaltranslation/gt/blob/main/README.md)).

### 2. `gt.config.json` (project root)

Shared across React ecosystem; CLI and runtime both read it ([configuration](https://generaltranslation.com/en-US/docs/react/api/config/gt-config-json)).

Recommended shape for this product (English **source** in code, Portuguese **target**):

```json
{
  "defaultLocale": "en",
  "locales": ["pt-BR"],
  "files": {
    "gt": {
      "output": "src/_gt/[locale].json"
    }
  }
}
```

- **`defaultLocale`** = language the app is **written in** (source / missing-translation fallback), **not** “product homepage language” ([SPA quickstart](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart); [config `defaultLocale`](https://generaltranslation.com/en-US/docs/react/api/config/gt-config-json)).
- **`locales`** = **target** locales to translate into ([same](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart)).
- **`pt-BR`** is a documented BCP 47 locale (“Portuguese as used in Brazil”) ([locale codes](https://generaltranslation.com/en-US/docs/platform/core/guides/locale-codes)). Platform translation support is the searchable [supported locales](https://generaltranslation.com/en-US/docs/platform/dashboard/reference/supported-locales) list.
- Put outputs under **`src/`** so Vite can `import()` them as modules ([SPA quickstart](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart); [local storage guide](https://generaltranslation.com/en-US/docs/react/guides/local-tx)).

Official vite example uses `defaultLocale: "en"` and targets like `zh`/`fr`/`es`/`ja` with `src/_gt/[locale].json` ([`examples/vite-spa/gt.config.json`](https://github.com/generaltranslation/gt/blob/main/examples/vite-spa/gt.config.json)).

### 3. `loadTranslations`

```ts
// src/loadTranslations.ts
export default async function loadTranslations(locale: string) {
  try {
    const translations = await import(`./_gt/${locale}.json`);
    return translations.default;
  } catch (error) {
    console.warn(`No translations found for ${locale}`);
    return {};
  }
}
```

([SPA quickstart §3](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart); [vite-spa `loadTranslations.ts`](https://github.com/generaltranslation/gt/blob/main/examples/vite-spa/src/loadTranslations.ts))

Docs note Rollup may need a **static locale → import map** instead of a fully dynamic path ([developing SPA translations](https://generaltranslation.com/en-US/docs/react/guides/developing-spa-translations); SPA quickstart note). Prefer the static map if the bundler complains.

### 4. Initialize before first render

SPA pattern: **await `initializeGTSPA`**, then dynamically import the app entry. Point `index.html` at this bootstrap module ([SPA quickstart §4](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart); [vite-spa `src/index.ts`](https://github.com/generaltranslation/gt/blob/main/examples/vite-spa/src/index.ts)):

```ts
// src/index.ts (or equivalent bootstrap)
import { initializeGTSPA } from 'gt-react';
import gtConfig from '../gt.config.json';
import loadTranslations from './loadTranslations';

await initializeGTSPA({
  ...gtConfig,
  loadTranslations,
  // optional: projectId / devApiKey for CDN + on-demand dev translation
});

await import('./main'); // only after GT is ready
```

Important SPA facts from the same quickstart:

- Config is **immutable for the app lifetime** after init.
- **You do not need `<GTProvider>`** in a client-only SPA (unlike SSR React / Next / TanStack Start).
- Do not load modules that call module-level `t()` **before** init finishes.

`initializeGTSPA` resolves the active locale from **cookies and the browser**, creates the translation cache, and preloads translations; it returns a **Promise** — await before render. Optional `locale` **skips detection** when set. Optional `htmlTagOptions` syncs `<html lang>` / `dir` ([configuration / `initializeGTSPA`](https://generaltranslation.com/en-US/docs/react/api/components/gtprovider)).

### 5. Mark copy

- JSX: `<T>...</T>` ([SPA quickstart §5](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart))
- Standalone / module-level strings: `t()` / `useGT()` (same; SSR quickstart also documents `useGT` for attributes)

### 6. Generate translations

```bash
npx gt auth          # GT_PROJECT_ID + GT_API_KEY in .env.local (production key for CLI)
npx gt translate     # writes src/_gt/<locale>.json
```

Wire into build, e.g. `"build": "npx gt translate && vite build"` ([local storage](https://generaltranslation.com/en-US/docs/react/guides/local-tx); [SSR React quickstart deploy](https://generaltranslation.com/en-US/docs/react/react-quickstart)). Never expose production `gtx-api-*` keys in browser code ([SPA quickstart](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart)).

### 7. Optional Vite compiler (dev DX)

```ts
// vite.config.ts
import react from '@vitejs/plugin-react';
import { vite as gtCompiler } from '@generaltranslation/compiler';
import { defineConfig } from 'vite';
import gtConfig from './gt.config.json';

export default defineConfig({
  plugins: [react(), gtCompiler({ ...gtConfig })],
});
```

Enable `files.gt.parsingFlags.devHotReload: true` in `gt.config.json`. Pass **`VITE_GT_PROJECT_ID`** / **`VITE_GT_DEV_API_KEY`** (`gtx-dev-*` only) into `initializeGTSPA` ([developing SPA translations](https://generaltranslation.com/en-US/docs/react/guides/developing-spa-translations); [vite-spa `vite.config.ts`](https://github.com/generaltranslation/gt/blob/main/examples/vite-spa/vite.config.ts)).

Libraries work **without** the platform as a normal i18n stack if you supply translation files yourself ([docs FAQ](https://generaltranslation.com/en-US/docs)).

## Runtime locale switching

From [Managing locales](https://generaltranslation.com/en-US/docs/react/guides/languages) and [SPA quickstart §6](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart):

| Approach | Import from `gt-react` |
| --- | --- |
| Built-in dropdown | `<LocaleSelector />` |
| Custom control | `useLocale` + `useLocales` + `useSetLocale` (or `useLocaleSelector` in older API tabs) |

Behavior on the web:

1. User selects a locale.
2. Preference is persisted in cookie **`generaltranslation.locale`**.
3. Page **reloads**; `initializeGTSPA` runs again and loads that locale’s translations before render.

Read helpers: `useLocale`, `useDefaultLocale`, `useLocaleDirection`, `useLocaleProperties` ([managing locales](https://generaltranslation.com/en-US/docs/react/guides/languages)). Sticky wrong language while testing → clear that cookie ([SPA troubleshooting](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart)).

`localeRouting` (pathname prefixes) is for **TanStack Start / Next middleware**, and **does not affect plain React SPAs** ([config `localeRouting`](https://generaltranslation.com/en-US/docs/react/api/config/gt-config-json)).

## Default UI language = PT-BR (with English selectable)

GT’s **`defaultLocale` is the source language of the codebase**, not “first paint language.” Map preference is: **code/docs in English**, **UI defaults to PT-BR**, English optional.

Recommended mapping:

| Concern | Setting |
| --- | --- |
| Source strings in components | English → `defaultLocale: "en"` |
| Translated UI | `locales: ["pt-BR"]` (add more targets later if needed) |
| User can pick English | `<LocaleSelector />` / `useSetLocale('en')` — source locale remains available as the untranslated / default locale in the GT model ([managing locales](https://generaltranslation.com/en-US/docs/react/guides/languages); vite example keeps `"en"` as `defaultLocale` while targets are only non-English) |
| First visit should show PT-BR | Do **not** hardcode `locale: "pt-BR"` on every boot if you also want cookie persistence — that option **skips detection** ([`initializeGTSPA` options](https://generaltranslation.com/en-US/docs/react/api/components/gtprovider)). Prefer: omit `locale` and rely on cookie → browser negotiation, **or** pass `locale` only when no `generaltranslation.locale` cookie exists (product default `pt-BR`), otherwise let detection/cookie win. |

Semantic trap to avoid: setting `defaultLocale: "pt-BR"` would mean writing source UI in Portuguese, which conflicts with “code/docs in English.”

## Constraints vs Next-oriented docs

| Topic | Vite SPA (`gt-react`) | Next.js (`gt-next`) |
| --- | --- | --- |
| Package | `gt-react` | `gt-next` (+ often still React APIs) |
| Init | `initializeGTSPA` in browser entry | `withGTConfig` plugin; **no** `initializeGT*` ([config note](https://generaltranslation.com/en-US/docs/react/api/config/gt-config-json)) |
| Provider | **Not required** for SPA | Server/locale props / App Router patterns ([React SSR quickstart](https://generaltranslation.com/en-US/docs/react/react-quickstart) vs [Next overview](https://generaltranslation.com/en-US/docs/react/overview)) |
| Locale in URL | N/A for plain SPA (`localeRouting` ignored) | Middleware `localeRouting` defaults **true** on Next ([config](https://generaltranslation.com/en-US/docs/react/api/config/gt-config-json)) |
| Env for browser | `VITE_GT_PROJECT_ID` / `VITE_GT_DEV_API_KEY` | Framework public env conventions ([SSR React quickstart](https://generaltranslation.com/en-US/docs/react/react-quickstart); [SPA developing guide](https://generaltranslation.com/en-US/docs/react/guides/developing-spa-translations)) |
| Translation files | Prefer `src/_gt/` for Vite | Often `loadTranslations.ts` + plugin path ([local storage](https://generaltranslation.com/en-US/docs/react/guides/local-tx)) |

Shared across frameworks: `<T>`, string hooks, `gt.config.json` fields, `gt translate` CLI ([overview shared model](https://generaltranslation.com/en-US/docs/react/overview)).

## Convexplate-shaped checklist

1. Add `gt-react` + `gt` (+ optional `@generaltranslation/compiler`).
2. Add root `gt.config.json` with `defaultLocale: "en"`, `locales: ["pt-BR"]`, `files.gt.output: "src/_gt/[locale].json"`.
3. Bootstrap entry: `await initializeGTSPA(...)` then import router/`main` (TanStack Router mounts **after** GT init).
4. Wrap user-facing copy in `<T>` / `t()` / `useGT()`; add `<LocaleSelector />` (or custom switcher) in chrome.
5. `npx gt auth` + `npx gt translate`; keep `gt translate` in production build.
6. Decide first-visit PT-BR policy (cookie-aware `locale` vs browser detection) — open product detail still listed under map “Not yet specified” for locale preference storage beyond GT’s cookie.

## Sources

- [Docs introduction / library choice FAQ](https://generaltranslation.com/en-US/docs)
- [React ecosystem overview](https://generaltranslation.com/en-US/docs/react/overview)
- [React SPA Quickstart](https://generaltranslation.com/en-US/docs/react/react-spa-quickstart)
- [React SSR Quickstart](https://generaltranslation.com/en-US/docs/react/react-quickstart) (contrast; points Vite to SPA guide)
- [Configuration / `initializeGTSPA` / `gt.config.json`](https://generaltranslation.com/en-US/docs/react/api/config/gt-config-json) (same content also under GTProvider config URL)
- [Managing locales](https://generaltranslation.com/en-US/docs/react/guides/languages)
- [Storing translations locally](https://generaltranslation.com/en-US/docs/react/guides/local-tx)
- [Developing with SPA translations (Vite compiler)](https://generaltranslation.com/en-US/docs/react/guides/developing-spa-translations)
- [Locale codes (`pt-BR`)](https://generaltranslation.com/en-US/docs/platform/core/guides/locale-codes)
- [TanStack Start quickstart (experimental; not our stack)](https://generaltranslation.com/en-US/docs/react/tanstack-start-quickstart)
- [generaltranslation/gt README](https://github.com/generaltranslation/gt/blob/main/README.md)
- [packages/react README](https://github.com/generaltranslation/gt/blob/main/packages/react/README.md)
- [examples/vite-spa](https://github.com/generaltranslation/gt/tree/main/examples/vite-spa)
