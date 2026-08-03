/**
 * Loads locale JSON written by `gt translate` (or hand-authored stubs).
 * Static map keeps Vite/Rollup happy with JSON modules.
 */
export default async function loadTranslations(locale: string) {
  switch (locale) {
    case 'pt-BR': {
      const translations = await import('./_gt/pt-BR.json');
      return translations.default;
    }
    default:
      return {};
  }
}
