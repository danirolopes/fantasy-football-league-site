import { v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { mutation, query } from './_generated/server';
import { optionalAuthUserId } from './lib/leagueArchiveAccess';
import {
  assertCanRemoveMember,
  assertCanSetMemberRole,
  clearClaimForUser,
  getLeagueOrThrow,
  listActiveOrganizationMembers,
} from './lib/leagueMemberAdmin';
import {
  ensureActorOrgAdminAuthz,
  isLeagueAdmin,
  requireLeagueAdminOrPlatformAdmin,
} from './lib/leagueMembership';
import { tenantsClient } from './lib/tenantsClient';

const memberRowValidator = v.object({
  userId: v.id('users'),
  name: v.union(v.string(), v.null()),
  email: v.union(v.string(), v.null()),
  role: v.union(v.literal('admin'), v.literal('member')),
  claimedOwnerId: v.union(v.id('owners'), v.null()),
  claimedOwnerName: v.union(v.string(), v.null()),
});

export const listLeagueMembers = query({
  args: { leagueId: v.id('leagues') },
  returns: v.union(v.array(memberRowValidator), v.null()),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!userId || !(await isLeagueAdmin(ctx, league.organizationId, userId))) {
      return null;
    }

    const members = await listActiveOrganizationMembers(ctx, league.organizationId);
    const rows = [];
    for (const member of members) {
      const memberUserId = member.userId as Id<'users'>;
      const user = await ctx.db.get(memberUserId);
      const claim = await ctx.db
        .query('claims')
        .withIndex('by_league_and_user', (q) =>
          q.eq('leagueId', league._id).eq('userId', memberUserId)
        )
        .unique();
      const owner = claim ? await ctx.db.get(claim.ownerId) : null;
      const role = member.role === 'admin' ? ('admin' as const) : ('member' as const);
      rows.push({
        userId: memberUserId,
        name: user?.name ?? null,
        email: user?.email ?? null,
        role,
        claimedOwnerId: claim?.ownerId ?? null,
        claimedOwnerName: owner?.displayName ?? null,
      });
    }

    rows.sort((a, b) => {
      const nameA = (a.name ?? a.email ?? a.userId).toLowerCase();
      const nameB = (b.name ?? b.email ?? b.userId).toLowerCase();
      return nameA.localeCompare(nameB);
    });
    return rows;
  },
});

export const clearMemberClaim = mutation({
  args: {
    leagueId: v.id('leagues'),
    userId: v.id('users'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await getLeagueOrThrow(ctx, args.leagueId);
    await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    await clearClaimForUser(ctx, args.leagueId, args.userId);
    return null;
  },
});

export const setLeagueMemberRole = mutation({
  args: {
    leagueId: v.id('leagues'),
    userId: v.id('users'),
    role: v.union(v.literal('admin'), v.literal('member')),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await getLeagueOrThrow(ctx, args.leagueId);
    const actorId = await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    await assertCanSetMemberRole(ctx, {
      organizationId: league.organizationId,
      actorId,
      targetUserId: args.userId,
      nextRole: args.role,
    });

    await ensureActorOrgAdminAuthz(ctx, league.organizationId, actorId);
    await tenantsClient.updateMemberRole(
      ctx,
      actorId,
      league.organizationId,
      args.userId,
      args.role
    );
    return null;
  },
});

export const removeLeagueMember = mutation({
  args: {
    leagueId: v.id('leagues'),
    userId: v.id('users'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await getLeagueOrThrow(ctx, args.leagueId);
    const actorId = await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    await assertCanRemoveMember(ctx, {
      organizationId: league.organizationId,
      actorId,
      targetUserId: args.userId,
    });

    await clearClaimForUser(ctx, args.leagueId, args.userId);
    await ensureActorOrgAdminAuthz(ctx, league.organizationId, actorId);
    await tenantsClient.removeMember(ctx, actorId, league.organizationId, args.userId);
    return null;
  },
});
