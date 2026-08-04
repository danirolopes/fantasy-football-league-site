/** Mirrors client/src/gt-bootstrap.ts — source locale for copy assertions. */
const LOCALE_COOKIE = 'generaltranslation.locale';
const E2E_LOCALE = 'en';

/** Pin UI to English before app JS reads the GT cookie. */
export function pinEnglishLocale() {
  cy.setCookie(LOCALE_COOKIE, E2E_LOCALE, { path: '/' });
}

export function pinEnglishLocaleOnWindow(win: Window) {
  win.document.cookie = `${LOCALE_COOKIE}=${E2E_LOCALE}; path=/`;
}
