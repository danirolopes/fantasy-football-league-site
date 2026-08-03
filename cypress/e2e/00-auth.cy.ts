describe('Auth flow', () => {
  before(() => {
    Cypress.session.clearAllSavedSessions();
  });

  it('signs in through emulated Google OAuth and lands on Fantasy HoF archive', () => {
    cy.login('admin', { mode: 'fresh' });
    cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
    cy.get('[data-testid="league-switcher"]').should('contain', 'E2E Watch Your Mouth');
  });
});
