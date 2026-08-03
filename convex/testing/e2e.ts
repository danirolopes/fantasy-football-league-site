import { v } from 'convex/values';
import type { Id } from '../_generated/dataModel';
import { authz } from '../authz';
import { bootstrapPlatformAdmin, orgScope } from '../lib/auth';
import { sendInvitationEmail } from '../lib/invitations';
import {
  cancelPendingInvitationsForEmail,
  cancelPendingInvitationsForOrgEmail,
  markUserInvited,
  markUserPending,
  seedActiveUser,
} from '../lib/onboarding';
import { generateInviteToken } from '../lib/inviteToken';
import { tenantsClient } from '../lib/tenantsClient';
import { ensureUserByEmail } from '../lib/users';
import { internalMutation, type MutationCtx } from '../_generated/server';

export const DEV_ADMIN_EMAIL = 'dev@example.com';
export const PLATFORM_ADMIN_EMAIL = 'platform@example.com';
export const ORG_A_ADMIN_EMAIL = 'org-admin@example.com';
export const ORG_A_MEMBER_EMAIL = 'member@example.com';
export const ORG_B_ADMIN_EMAIL = 'org-b-admin@example.com';
export const ORG_B_MEMBER_EMAIL = 'org-b-member@example.com';
export const PENDING_USER_EMAIL = 'pending@example.com';
export const INVITED_USER_EMAIL = 'invited@example.com';
export const E2E_IMMEDIATE_EMAIL = 'e2e-immediate@example.com';

const E2E_INVITE_EMAILS = [PENDING_USER_EMAIL, INVITED_USER_EMAIL, E2E_IMMEDIATE_EMAIL] as const;

const ORG_A_NAME = 'E2E Watch Your Mouth';
const ORG_A_SLUG = 'e2e-watch-your-mouth';
const ORG_B_NAME = 'E2E Rival League';
const ORG_B_SLUG = 'e2e-rival-league';

async function ensureLeagueForOrg(
  ctx: MutationCtx,
  organizationId: string,
  name: string,
  slug: string
) {
  const bySlug = await ctx.db
    .query('leagues')
    .withIndex('by_slug', (q) => q.eq('slug', slug))
    .unique();
  if (bySlug) {
    if (bySlug.organizationId !== organizationId) {
      await ctx.db.patch(bySlug._id, { organizationId, name });
    }
    return bySlug._id;
  }
  const byOrg = await ctx.db
    .query('leagues')
    .withIndex('by_organization', (q) => q.eq('organizationId', organizationId))
    .unique();
  if (byOrg) {
    await ctx.db.patch(byOrg._id, { slug, name });
    return byOrg._id;
  }
  return await ctx.db.insert('leagues', {
    organizationId,
    slug,
    name,
    visibility: 'public',
    paletteKey: 'wyml',
    inviteToken: generateInviteToken(),
  });
}

async function resetInviteeUser(
  ctx: MutationCtx,
  platformUserId: Id<'users'>,
  organizationId: string | null,
  email: string,
  displayName: string
) {
  if (organizationId) {
    await cancelPendingInvitationsForOrgEmail(ctx, platformUserId, organizationId, email);
  }
  await cancelPendingInvitationsForEmail(ctx, platformUserId, email);

  const { user } = await ensureUserByEmail(ctx, email, displayName);
  if (organizationId) {
    const member = await tenantsClient.getMember(ctx, organizationId, user._id);
    if (member) {
      await tenantsClient.removeMember(ctx, platformUserId, organizationId, user._id);
    }
  }

  await ctx.db.patch(user._id, {
    onboardingStatus: undefined,
    invitedAt: undefined,
    activatedAt: undefined,
  });

  return user;
}

async function seedOrgMember(
  ctx: MutationCtx,
  platformUserId: Id<'users'>,
  organizationId: string,
  memberUserId: Id<'users'>,
  role: 'admin' | 'member'
) {
  const existing = await tenantsClient.getMember(ctx, organizationId, memberUserId);
  if (!existing) {
    await tenantsClient.addMember(ctx, platformUserId, organizationId, memberUserId, role);
  } else if (existing.role !== role) {
    await tenantsClient.updateMemberRole(ctx, platformUserId, organizationId, memberUserId, role);
  }

  const tenantAuthz = authz.withTenant(organizationId);
  const hasRole = await tenantAuthz.hasRole(ctx, memberUserId, role, orgScope(organizationId));
  if (!hasRole) {
    await tenantAuthz.assignRole(
      ctx,
      memberUserId,
      role,
      orgScope(organizationId),
      undefined,
      platformUserId
    );
  } else {
    await tenantAuthz.recomputeUser(ctx, memberUserId);
  }

  await seedActiveUser(ctx, memberUserId);
}

async function seedDraftInvitation(
  ctx: MutationCtx,
  platformUserId: Id<'users'>,
  organizationId: string,
  email: string,
  role: 'admin' | 'member'
) {
  await cancelPendingInvitationsForOrgEmail(ctx, platformUserId, organizationId, email);
  const { user } = await ensureUserByEmail(ctx, email);
  await markUserPending(ctx, user._id);
  await tenantsClient.inviteMember(ctx, platformUserId, organizationId, email, role, {
    identifierType: 'email',
  });
  return user;
}

async function ensureOrganization(
  ctx: MutationCtx,
  platformUserId: Id<'users'>,
  name: string,
  slug: string
) {
  const existing = await tenantsClient.getOrganizationBySlug(ctx, slug);
  if (existing) {
    return existing._id;
  }
  return await tenantsClient.createOrganization(ctx, platformUserId, name, { slug });
}

async function prepareE2eReset(ctx: MutationCtx, platformUserId: Id<'users'>) {
  const orgA = await tenantsClient.getOrganizationBySlug(ctx, ORG_A_SLUG);
  const orgB = await tenantsClient.getOrganizationBySlug(ctx, ORG_B_SLUG);
  const orgIds = [orgA?._id, orgB?._id].filter((id): id is string => Boolean(id));

  for (const organizationId of orgIds) {
    for (const email of E2E_INVITE_EMAILS) {
      await cancelPendingInvitationsForOrgEmail(ctx, platformUserId, organizationId, email);
    }
  }

  for (const email of E2E_INVITE_EMAILS) {
    await cancelPendingInvitationsForEmail(ctx, platformUserId, email);
  }

  await resetInviteeUser(
    ctx,
    platformUserId,
    orgA?._id ?? null,
    PENDING_USER_EMAIL,
    'Pending User'
  );
  await resetInviteeUser(
    ctx,
    platformUserId,
    orgA?._id ?? null,
    INVITED_USER_EMAIL,
    'Invited User'
  );
  await resetInviteeUser(
    ctx,
    platformUserId,
    orgA?._id ?? null,
    E2E_IMMEDIATE_EMAIL,
    'E2E Immediate User'
  );
}

async function ensureInvitationWithEmail(
  ctx: MutationCtx,
  platformUserId: Id<'users'>,
  organizationId: string,
  organizationName: string,
  email: string,
  role: 'admin' | 'member'
) {
  await cancelPendingInvitationsForOrgEmail(ctx, platformUserId, organizationId, email);

  const invitation = await tenantsClient.inviteMember(
    ctx,
    platformUserId,
    organizationId,
    email,
    role,
    {
      identifierType: 'email',
    }
  );

  await sendInvitationEmail(ctx, {
    inviteeIdentifier: invitation.inviteeIdentifier,
    organizationName,
    invitationId: invitation.invitationId,
  });

  return invitation;
}

/** Seeds the dev admin user for OAuth emulator sign-in. */
export const seedAdminUser = internalMutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const { user, created } = await ensureUserByEmail(ctx, DEV_ADMIN_EMAIL, name);
    return {
      _id: user._id,
      action: created ? ('created' as const) : ('promoted' as const),
    };
  },
});

/** Resets Cypress fixture data for multi-tenant e2e. */
export const reset = internalMutation({
  args: { userId: v.optional(v.id('users')) },
  handler: async (ctx, args) => {
    const { user: platformUser } = await ensureUserByEmail(
      ctx,
      PLATFORM_ADMIN_EMAIL,
      'Platform Admin'
    );
    await bootstrapPlatformAdmin(ctx, platformUser._id);
    await prepareE2eReset(ctx, platformUser._id);

    const { user: orgAAdmin } = await ensureUserByEmail(ctx, ORG_A_ADMIN_EMAIL, 'Org A Admin');
    const { user: orgAMember } = await ensureUserByEmail(ctx, ORG_A_MEMBER_EMAIL, 'Org A Member');
    const { user: orgBAdmin } = await ensureUserByEmail(ctx, ORG_B_ADMIN_EMAIL, 'Org B Admin');
    const { user: orgBMember } = await ensureUserByEmail(ctx, ORG_B_MEMBER_EMAIL, 'Org B Member');
    const { user: devAdmin } = await ensureUserByEmail(ctx, DEV_ADMIN_EMAIL, 'Dev User');

    const orgAId = await ensureOrganization(ctx, platformUser._id, ORG_A_NAME, ORG_A_SLUG);
    const orgBId = await ensureOrganization(ctx, platformUser._id, ORG_B_NAME, ORG_B_SLUG);
    await ensureLeagueForOrg(ctx, orgAId, ORG_A_NAME, ORG_A_SLUG);
    await ensureLeagueForOrg(ctx, orgBId, ORG_B_NAME, ORG_B_SLUG);

    await seedOrgMember(ctx, platformUser._id, orgAId, orgAAdmin._id, 'admin');
    await seedOrgMember(ctx, platformUser._id, orgAId, orgAMember._id, 'member');
    await seedOrgMember(ctx, platformUser._id, orgAId, devAdmin._id, 'admin');
    await seedOrgMember(ctx, platformUser._id, orgBId, orgBAdmin._id, 'admin');
    await seedOrgMember(ctx, platformUser._id, orgBId, orgBMember._id, 'member');

    await seedDraftInvitation(ctx, platformUser._id, orgAId, PENDING_USER_EMAIL, 'member');

    const { user: invitedUser } = await ensureUserByEmail(ctx, INVITED_USER_EMAIL, 'Invited User');
    await markUserPending(ctx, invitedUser._id);
    const invitation = await ensureInvitationWithEmail(
      ctx,
      platformUser._id,
      orgAId,
      ORG_A_NAME,
      INVITED_USER_EMAIL,
      'member'
    );
    await markUserInvited(ctx, invitedUser._id);

    return {
      adminEmail: DEV_ADMIN_EMAIL,
      orgAId,
      orgAName: ORG_A_NAME,
      orgASlug: ORG_A_SLUG,
      orgAAdminEmail: ORG_A_ADMIN_EMAIL,
      orgAMemberEmail: ORG_A_MEMBER_EMAIL,
      orgBId,
      orgBName: ORG_B_NAME,
      orgBSlug: ORG_B_SLUG,
      orgBAdminEmail: ORG_B_ADMIN_EMAIL,
      orgBMemberEmail: ORG_B_MEMBER_EMAIL,
      platformAdminEmail: PLATFORM_ADMIN_EMAIL,
      pendingUserEmail: PENDING_USER_EMAIL,
      invitedUserEmail: INVITED_USER_EMAIL,
      invitationId: invitation.invitationId,
      invitationAcceptPath: `/accept-invitation/${invitation.invitationId}`,
      orgAdminEmail: ORG_A_ADMIN_EMAIL,
      memberEmail: ORG_A_MEMBER_EMAIL,
      orgId: orgAId,
      orgName: ORG_A_NAME,
      orgSlug: ORG_A_SLUG,
      seedUserId: args.userId ?? devAdmin._id,
    };
  },
});
