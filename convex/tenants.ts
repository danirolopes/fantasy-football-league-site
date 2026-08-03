import { makeTenantsAPI } from '@djpanda/convex-tenants';
import { components } from './_generated/api';
import type { MutationCtx, QueryCtx } from './_generated/server';
import { authz, tenantsPermissionMap } from './authz';
import { resolveActingUserId } from './lib/auth';
import { afterInvitationResent } from './lib/invitations';
import { markUserInvited } from './lib/onboarding';
import { resolveCanonicalUserByEmail } from './lib/users';
import { SEVEN_DAYS_MS, TENANT_ROLE_HIERARCHY, TENANT_VALID_ROLES } from './lib/tenantsClient';

export { SEVEN_DAYS_MS, TENANT_ROLE_HIERARCHY, TENANT_VALID_ROLES };

export const {
  listOrganizations,
  getOrganization,
  getOrganizationBySlug,
  createOrganization,
  updateOrganization,
  transferOwnership,
  deleteOrganization,
  listMembers,
  countMembers,
  getMember,
  getCurrentMember,
  getCurrentUserEmail,
  checkMemberPermission,
  addMember,
  bulkAddMembers,
  removeMember,
  bulkRemoveMembers,
  updateMemberRole,
  suspendMember,
  unsuspendMember,
  leaveOrganization,
  listTeams,
  listTeamsAsTree,
  countTeams,
  getTeam,
  listTeamMembers,
  isTeamMember,
  createTeam,
  updateTeam,
  deleteTeam,
  addTeamMember,
  updateTeamMemberRole,
  removeTeamMember,
  listInvitations,
  countInvitations,
  getInvitation,
  getPendingInvitations,
  inviteMember,
  bulkInviteMembers,
  acceptInvitation,
  resendInvitation,
  cancelInvitation,
  declineInvitation,
  checkPermission,
  checkAnyPermission,
  getUserPermissions,
  getUserRoles,
  hasRole,
  grantPermission,
  denyPermission,
  recomputeUser,
  getAuditLog,
  syncRoles,
  syncRole,
} = makeTenantsAPI(components.tenants, {
  authz,
  creatorRole: 'admin',
  permissionMap: tenantsPermissionMap,
  roleHierarchy: TENANT_ROLE_HIERARCHY,
  validRoles: [...TENANT_VALID_ROLES],
  defaultInvitationExpiration: SEVEN_DAYS_MS,
  // Members may belong to multiple Leagues (CONTEXT.md).
  maxOrganizations: 50,
  auth: async (ctx) => {
    return await resolveActingUserId(ctx as QueryCtx | MutationCtx);
  },
  getUser: async (ctx, userId) => {
    const user = await ctx.db.get(userId);
    return user ? { name: user.name ?? undefined, email: user.email ?? undefined } : null;
  },
  validateInvitationAccept: async () => {
    return { allowed: true };
  },
  onInvitationCreated: async (ctx, invitation) => {
    const user = await resolveCanonicalUserByEmail(
      ctx as MutationCtx,
      invitation.inviteeIdentifier
    );
    if (user) {
      await markUserInvited(ctx as MutationCtx, user._id);
    }
  },
  onInvitationResent: async (ctx, invitation) => {
    await afterInvitationResent(ctx as MutationCtx, {
      inviteeIdentifier: invitation.inviteeIdentifier,
      organizationName: invitation.organizationName,
      invitationId: invitation.invitationId,
    });
  },
});
