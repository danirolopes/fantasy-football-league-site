import './commands';
import { pinEnglishLocale } from './locale';

Cypress.on('uncaught:exception', (err) => {
  if (err.message.includes('ResizeObserver loop')) {
    return false;
  }
});

// Specs assert English source copy. Product first-visit default is pt-BR.
beforeEach(() => {
  pinEnglishLocale();
});
