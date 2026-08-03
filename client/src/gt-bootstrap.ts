import { initializeGTSPA } from 'gt-react';
import loadTranslations from './loadTranslations';

/** Mirrors root `gt.config.json` for the SPA runtime (Vite root is `client/`). */
const gtConfig = {
  defaultLocale: 'en',
  locales: ['pt-BR'] as string[],
};

const LOCALE_COOKIE = 'generaltranslation.locale';
const PRODUCT_DEFAULT_LOCALE = 'pt-BR';

function hasLocaleCookie(): boolean {
  return document.cookie.split('; ').some((row) => row.startsWith(`${LOCALE_COOKIE}=`));
}

await initializeGTSPA({
  ...gtConfig,
  loadTranslations,
  projectId: import.meta.env.VITE_GT_PROJECT_ID,
  devApiKey: import.meta.env.VITE_GT_DEV_API_KEY,
  // Source locale is `en` (code); first visit defaults UI to PT-BR.
  // Cookie present → omit `locale` so GT detection/cookie wins.
  ...(hasLocaleCookie() ? {} : { locale: PRODUCT_DEFAULT_LOCALE }),
  htmlTagOptions: {
    updateHtmlLangTag: true,
    updateHtmlDirTag: true,
  },
});

await import('./main');
