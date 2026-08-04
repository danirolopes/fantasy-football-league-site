import type { E2eContext } from '../support/e2e-context';

describe('Platform admin League switch', () => {
  it('browses public Leagues from the directory and archive switcher', () => {
    cy.loadE2eContext().then((ctx) => {
      cy.login('platformAdmin');
      cy.visit('/leagues');

      cy.get('[data-testid="league-directory"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="public-league-link"]').contains(ctx.orgAName).click();
      cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgAName);

      cy.get('[data-testid="league-switcher"]').click();
      cy.contains('Browse public Leagues').click();
      cy.get('[data-testid="league-directory"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="public-league-link"]').contains(ctx.orgBName).click();
      cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgBName);
    });
  });
});

describe('League display for Members', () => {
  it('lands on League archive without needing the plate org switcher', () => {
    cy.loadE2eContext().then((ctx: E2eContext) => {
      cy.login('orgAdmin');
      cy.visit('/');
      cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
      cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgAName);
      cy.get('[data-testid="org-switcher-trigger"]').should('not.exist');
    });
  });
});
