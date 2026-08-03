describe('Shell & navigation', () => {
  beforeEach(() => {
    cy.login('orgAdmin');
  });

  it('redirects a League Member to their archive home', () => {
    cy.visit('/');
    cy.get('[data-testid="league-archive"]', { timeout: 20000 }).should('be.visible');
    cy.get('[data-testid="league-switcher"]').should('contain', 'E2E Watch Your Mouth');
  });

  it('renders 404 for unknown routes', () => {
    cy.visit('/does-not-exist', { failOnStatusCode: false });
    cy.contains('Page not found').should('be.visible');
  });

  it('shows the public directory when requested', () => {
    cy.visit('/?directory=1');
    cy.get('[data-testid="product-home"]', { timeout: 20000 }).should('be.visible');
    cy.contains('Public Leagues').should('be.visible');
    cy.get('[data-testid="public-league-link"]').should('contain', 'E2E Watch Your Mouth');
  });
});
