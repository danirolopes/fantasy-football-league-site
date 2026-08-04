import { ConvexError } from 'convex/values';
import { components } from '../_generated/api';
import type { Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { authz } from '../authz';
import { isPlatformAdmin, orgScope, requireUserId } from './auth';
import { joinRoleWhenMembersExist } from './leagueAdminRules';
import { listActiveOrganizationMembers } from './leagueMemberAdmin';
import { tenantsClient } from './tenantsClient';

type DbCtx = QueryCtx | MutationCtx;

export async function getLeagueMember(ctx: DbCtx, organizationId: string, userId: Id<'users'>) {
  return await tenantsClient.getMember(ctx, organizationId, userId);
}

/** Requires an active League membership (Claim / comments / reactions). */
export async function requireLeagueMember(
  ctx: DbCtx,
  organizationId: string,
  userId?: Id<'users'>
) {
  const resolvedUserId = userId ?? (await requireUserId(ctx));
  const member = await getLeagueMember(ctx, organizationId, resolvedUserId);
  if (!member || (member.status ?? 'active') !== 'active') {
    throw new ConvexError('League membership required');
  }
  return {
    userId: resolvedUserId,
    role: member.role as 'admin' | 'member',
    isMember: true as const,
  };
}

export async function isLeagueAdmin(
  ctx: DbCtx,
  organizationId: string,
  userId: Id<'users'>
): Promise<boolean> {
  if (await isPlatformAdmin(ctx, userId)) {
    return true;
  }
  const member = await getLeagueMember(ctx, organizationId, userId);
  return Boolean(member && member.role === 'admin' && (member.status ?? 'active') === 'active');
}

export async function requireLeagueAdminOrPlatformAdmin(ctx: MutationCtx, organizationId: string) {
  const userId = await requireUserId(ctx);
  if (!(await isLeagueAdmin(ctx, organizationId, userId))) {
    throw new ConvexError('League Admin access required');
  }
  return userId;
}

/**
 * Tenants member mutations require org-scoped authz (`members:updateRole`, etc.).
 * App gates already verified League Admin / Platform Admin; heal authz so the
 * tenants client check passes (Platform Admin may lack org membership; older
 * Invite Link joins used the wrong scope type `org` instead of `organization`).
 */
export async function ensureActorOrgAdminAuthz(
  ctx: MutationCtx,
  organizationId: string,
  actorId: Id<'users'>
) {
  const scope = orgScope(organizationId);
  const tenantAuthz = authz.withTenant(organizationId);
  if (!(await tenantAuthz.hasRole(ctx, actorId, 'admin', scope))) {
    await tenantAuthz.assignRole(ctx, actorId, 'admin', scope, undefined, actorId);
  }
}

/**
 * Add a Member via Invite Link redeem (bypasses tenants addMember authz;
 * token validation is the gate). Assigns org-scoped authz role.
 */
export async function addLeagueMemberFromInvite(
  ctx: MutationCtx,
  args: {
    organizationId: string;
    userId: Id<'users'>;
    role: 'admin' | 'member';
  }
) {
  const existing = await tenantsClient.getMember(ctx, args.organizationId, args.userId);
  if (existing) {
    return { alreadyMember: true as const, role: existing.role as 'admin' | 'member' };
  }

  await ctx.runMutation(components.tenants.members.addMember, {
    userId: args.userId,
    organizationId: args.organizationId,
    memberUserId: args.userId,
    role: args.role,
  });

  await authz
    .withTenant(args.organizationId)
    .assignRole(ctx, args.userId, args.role, orgScope(args.organizationId), undefined, args.userId);

  return { alreadyMember: false as const, role: args.role };
}

/** First Member to join a League with no League Admin becomes League Admin. */
export async function resolveJoinRole(
  ctx: DbCtx,
  organizationId: string
): Promise<'admin' | 'member'> {
  const members = await listActiveOrganizationMembers(ctx, organizationId);
  return joinRoleWhenMembersExist(members);
}
