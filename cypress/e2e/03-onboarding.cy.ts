// Mutating tests change pending/invited state — reset fixtures before this spec runs.

import { waitForInvitationLink } from './helpers/email';
import {
  activateViaInvitationEmail,
  assertPendingInviteRow,
  checkRadixCheckbox,
  clickSendInvite,
  visitInvitationAccept,
  visitPlatformAdminProvisionedOrg,
} from './helpers/onboarding';

const IMMEDIATE_INVITE_EMAIL = 'e2e-immediate@example.com';

describe('Onboarding', () => {
  before(() => {
    cy.exec('pnpm run e2e:setup', { timeout: 120_000, failOnNonZeroExit: true });
  });

  describe('Onboarding gates', () => {
    it('blocks Google sign-in for pending users without an invitation', () => {
      cy.login('pending', { mode: 'attempt' });
      // Failed OAuth returns to the landing page (AuthForm redirectTo="/"), not /login.
      cy.get('[data-testid="button-sign-out"]').should('not.exist');
      cy.get('[data-testid="landing-page"]').should('be.visible');
      cy.visit('/login');
      cy.get('[data-testid="button-google-signin"]').should('be.visible');
    });

    it('allows Google sign-in for unprovisioned users without League membership', () => {
      // Invite Link path: unknown emails may complete Google OAuth; Membership still
      // requires redeeming a League Invite Link (see assertOAuthAllowed).
      cy.login('unprovisioned', { mode: 'fresh' });
      cy.get('[data-testid="button-sign-out"]').should('be.visible');
      cy.get('[data-testid="landing-page"]').should('be.visible');
      cy.get('[data-testid="league-archive"]').should('not.exist');
    });

    it('shows pending user row on platform admin panel', () => {
      cy.loadE2eContext().then((ctx) => {
        visitPlatformAdminProvisionedOrg(ctx.orgAId);
        assertPendingInviteRow(ctx.pendingUserEmail);
      });
    });
  });

  describe('Onboarding invitations', () => {
    beforeEach(() => {
      cy.exec('pnpm run e2e:setup', { timeout: 120_000, failOnNonZeroExit: true });
    });

    it('sends deferred invitation email and activates the invitee', () => {
      cy.loadE2eContext().then((ctx) => {
        visitPlatformAdminProvisionedOrg(ctx.orgAId);
        clickSendInvite(ctx.pendingUserEmail);

        waitForInvitationLink(ctx.pendingUserEmail).then((link) => {
          expect(link).to.include('/accept-invitation/');
        });

        activateViaInvitationEmail('pending');
        cy.get('[data-testid="league-archive"]').should('be.visible');
        cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgAName);
      });
    });

    it('shows invitation accept page for seeded invitation', () => {
      cy.loadE2eContext().then((ctx) => {
        visitInvitationAccept(ctx.invitationId);
        cy.get('[data-testid="accept-invitation-status"]').should('be.visible');
        cy.contains("You're Invited!").should('be.visible');
      });
    });

    it('delivers seeded invitation email to emulate Resend inbox', () => {
      cy.loadE2eContext().then((ctx) => {
        waitForInvitationLink(ctx.invitedUserEmail, ctx.invitationId).then((link) => {
          expect(link).to.include(ctx.invitationAcceptPath);
        });
      });
    });

    it('activates seeded invited user through inbox link and Google sign-in', () => {
      cy.loadE2eContext().then((ctx) => {
        activateViaInvitationEmail('invited', ctx.invitationId);
        cy.get('[data-testid="league-archive"]').should('be.visible');
        cy.get('[data-testid="league-switcher"]').should('contain', ctx.orgAName);
      });
    });

    it('sends invitation immediately when provisioning with send invite checked', () => {
      cy.loadE2eContext().then((ctx) => {
        visitPlatformAdminProvisionedOrg(ctx.orgAId, { fresh: true });
        cy.get('[data-testid="input-provision-email"]').clear().type(IMMEDIATE_INVITE_EMAIL);
        checkRadixCheckbox('checkbox-send-invite');
        cy.get('[data-testid="button-provision-user"]').click();

        waitForInvitationLink(IMMEDIATE_INVITE_EMAIL).then((link) => {
          expect(link).to.include('/accept-invitation/');
        });

        cy.contains(IMMEDIATE_INVITE_EMAIL).should('be.visible');
        cy.contains('[data-testid="provisioned-user-row"]', IMMEDIATE_INVITE_EMAIL).within(() => {
          cy.contains('invited').should('be.visible');
        });
      });
    });
  });
});
