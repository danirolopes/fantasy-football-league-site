describe('Permissions probe', () => {
  it('allows League admin to add members', () => {
    cy.login('orgAdmin');
    cy.visit('/dev/permissions');
    cy.get('[data-testid="permissions-debug-panel"]').should('contain', 'admin');
    cy.get('[data-testid="permission-members-add"]')
      .should('not.contain', 'checking')
      .and('contain', 'allowed');
  });

  it('denies League member from managing settings', () => {
    cy.login('member');
    cy.visit('/dev/permissions');
    cy.get('[data-testid="permission-settings-manage"]').should('contain', 'denied');
    cy.get('[data-testid="permission-settings-manage-denied"]').should('exist');
  });

  it('allows platform admin platform manage', () => {
    cy.login('platformAdmin');
    cy.visit('/dev/permissions');
    cy.get('[data-testid="permission-platform-manage"]').should('contain', 'allowed');
  });
});
