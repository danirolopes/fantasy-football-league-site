import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { isPlatformAdmin, requireUserId } from './lib/auth';
import { canCreateClaim } from './lib/claimsRules';
import { canBrowseLeagueArchive, optionalAuthUserId } from './lib/leagueArchiveAccess';
import {
  isLeagueAdmin,
  requireLeagueAdminOrPlatformAdmin,
  requireLeagueMember,
} from './lib/leagueMembership';
import { tenantsClient } from './lib/tenantsClient';

const claimStateValidator = v.object({
  isMember: v.boolean(),
  isLeagueAdmin: v.boolean(),
  isPlatformAdmin: v.boolean(),
  myClaimOwnerId: v.union(v.id('owners'), v.null()),
  claimedOwnerIds: v.array(v.id('owners')),
  unclaimedOwners: v.array(
    v.object({
      ownerId: v.id('owners'),
      displayName: v.string(),
    })
  ),
});

export const getClaimPromptState = query({
  args: { slug: v.string() },
  returns: v.union(claimStateValidator, v.null()),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!userId) {
      return {
        isMember: false,
        isLeagueAdmin: false,
        isPlatformAdmin: false,
        myClaimOwnerId: null,
        claimedOwnerIds: [],
        unclaimedOwners: [],
      };
    }

    const platform = await isPlatformAdmin(ctx, userId);
    const member = await tenantsClient.getMember(ctx, league.organizationId, userId);
    const isMember = Boolean(member && (member.status ?? 'active') === 'active');
    const leagueAdmin = await isLeagueAdmin(ctx, league.organizationId, userId);

    const owners = await ctx.db
      .query('owners')
      .withIndex('by_league', (q) => q.eq('leagueId', league._id))
      .collect();

    const allClaims = [];
    for (const owner of owners) {
      const claim = await ctx.db
        .query('claims')
        .withIndex('by_league_and_owner', (q) =>
          q.eq('leagueId', league._id).eq('ownerId', owner._id)
        )
        .unique();
      if (claim) {
        allClaims.push(claim);
      }
    }

    const myClaim = allClaims.find((c) => c.userId === userId) ?? null;
    const claimedOwnerIds = allClaims.map((c) => c.ownerId);
    const claimedSet = new Set(claimedOwnerIds.map(String));

    const unclaimedOwners = owners
      .filter((o) => !claimedSet.has(o._id))
      .map((o) => ({ ownerId: o._id, displayName: o.displayName }))
      .toSorted((a, b) => a.displayName.localeCompare(b.displayName));

    return {
      isMember,
      isLeagueAdmin: leagueAdmin,
      isPlatformAdmin: platform,
      myClaimOwnerId: myClaim?.ownerId ?? null,
      claimedOwnerIds,
      unclaimedOwners,
    };
  },
});

export const claimOwner = mutation({
  args: {
    leagueId: v.id('leagues'),
    ownerId: v.id('owners'),
  },
  returns: v.id('claims'),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    const { userId } = await requireLeagueMember(ctx, league.organizationId);

    const owner = await ctx.db.get(args.ownerId);
    if (!owner || owner.leagueId !== args.leagueId) {
      throw new ConvexError('Owner not found in this League');
    }

    const existingByUser = await ctx.db
      .query('claims')
      .withIndex('by_league_and_user', (q) => q.eq('leagueId', args.leagueId).eq('userId', userId))
      .unique();
    const existingByOwner = await ctx.db
      .query('claims')
      .withIndex('by_league_and_owner', (q) =>
        q.eq('leagueId', args.leagueId).eq('ownerId', args.ownerId)
      )
      .unique();

    const check = canCreateClaim({
      memberHasClaim: Boolean(existingByUser),
      ownerHasClaim: Boolean(existingByOwner),
    });
    if (!check.ok) {
      throw new ConvexError(
        check.reason === 'member_already_claimed'
          ? 'You already have a Claim in this League'
          : 'That Owner is already Claimed'
      );
    }

    return await ctx.db.insert('claims', {
      leagueId: args.leagueId,
      userId,
      ownerId: args.ownerId,
    });
  },
});

export const clearMyClaim = mutation({
  args: { leagueId: v.id('leagues') },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await requireLeagueMember(ctx, league.organizationId, userId);

    const claim = await ctx.db
      .query('claims')
      .withIndex('by_league_and_user', (q) => q.eq('leagueId', args.leagueId).eq('userId', userId))
      .unique();
    if (claim) {
      await ctx.db.delete(claim._id);
    }
    return null;
  },
});

export const removeClaim = mutation({
  args: {
    leagueId: v.id('leagues'),
    ownerId: v.id('owners'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);

    const claim = await ctx.db
      .query('claims')
      .withIndex('by_league_and_owner', (q) =>
        q.eq('leagueId', args.leagueId).eq('ownerId', args.ownerId)
      )
      .unique();
    if (claim) {
      await ctx.db.delete(claim._id);
    }
    return null;
  },
});

export const listLeagueClaims = query({
  args: { slug: v.string() },
  returns: v.array(
    v.object({
      ownerId: v.id('owners'),
      userId: v.id('users'),
      displayName: v.union(v.string(), v.null()),
    })
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return [];
    }

    const owners = await ctx.db
      .query('owners')
      .withIndex('by_league', (q) => q.eq('leagueId', league._id))
      .collect();

    const result = [];
    for (const owner of owners) {
      const claim = await ctx.db
        .query('claims')
        .withIndex('by_league_and_owner', (q) =>
          q.eq('leagueId', league._id).eq('ownerId', owner._id)
        )
        .unique();
      if (!claim) {
        continue;
      }
      const user = await ctx.db.get(claim.userId);
      result.push({
        ownerId: claim.ownerId,
        userId: claim.userId,
        displayName: user?.name ?? null,
      });
    }
    return result;
  },
});

export const getMemberProfile = query({
  args: {
    slug: v.string(),
    userId: v.id('users'),
  },
  returns: v.union(
    v.object({
      userId: v.id('users'),
      name: v.union(v.string(), v.null()),
      image: v.union(v.string(), v.null()),
      claimedOwnerId: v.union(v.id('owners'), v.null()),
      claimedOwnerName: v.union(v.string(), v.null()),
      isLeagueAdmin: v.boolean(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const viewerId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, viewerId))) {
      return null;
    }

    const user = await ctx.db.get(args.userId);
    if (!user) {
      return null;
    }

    const claim = await ctx.db
      .query('claims')
      .withIndex('by_league_and_user', (q) =>
        q.eq('leagueId', league._id).eq('userId', args.userId)
      )
      .unique();
    const owner = claim ? await ctx.db.get(claim.ownerId) : null;

    return {
      userId: user._id,
      name: user.name ?? null,
      image: user.image ?? null,
      claimedOwnerId: claim?.ownerId ?? null,
      claimedOwnerName: owner?.displayName ?? null,
      isLeagueAdmin: await isLeagueAdmin(ctx, league.organizationId, args.userId),
    };
  },
});
