describe('League settings & platform admin', () => {
  it('shows League settings for League admin', () => {
    cy.login('orgAdmin');
    cy.visit('/settings/members');
    cy.contains('League settings').should('be.visible');
    cy.contains('E2E Watch Your Mouth').should('be.visible');
  });

  it('shows platform admin League list', () => {
    cy.login('platformAdmin');
    cy.visit('/admin');
    cy.get('[data-testid="platform-admin-title"]').should('be.visible');
    cy.get('[data-testid="platform-org-list"]').should('exist');
    cy.contains('Create League').should('be.visible');
  });
});
