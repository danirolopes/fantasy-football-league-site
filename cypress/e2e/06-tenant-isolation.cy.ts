describe('Tenant isolation', () => {
  it('League A admin lands on League A archive', () => {
    cy.loadE2eContext().then((ctx) => {
      cy.login('orgAdmin');
      cy.visit('/');
      cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgAName);
      cy.location('pathname').should('include', `/league/${ctx.orgASlug}`);
    });
  });

  it('League B admin lands on League B archive', () => {
    cy.loadE2eContext().then((ctx) => {
      cy.login('orgBAdmin');
      cy.visit('/');
      cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgBName);
      cy.location('pathname').should('include', `/league/${ctx.orgBSlug}`);
    });
  });

  it('League A member lands on League A archive', () => {
    cy.loadE2eContext().then((ctx) => {
      cy.login('member');
      cy.visit('/');
      cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgAName);
    });
  });

  it('shows tenant probe page with current org context', () => {
    cy.login('orgAdmin');
    cy.visit('/dev/tenants');
    cy.get('[data-testid="tenant-current-org-name"]').should('not.contain', 'none');
  });

  it('platform admin can open either public League from the directory', () => {
    cy.loadE2eContext().then((ctx) => {
      cy.login('platformAdmin');
      cy.visit('/?directory=1');
      cy.get('[data-testid="public-league-link"]').contains(ctx.orgBName).click();
      cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgBName);
      cy.location('pathname').should('include', `/league/${ctx.orgBSlug}`);
    });
  });
});
