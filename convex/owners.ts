import { ConvexError, v } from 'convex/values';
import { mutation } from './_generated/server';
import { requireLeagueAdminOrPlatformAdmin } from './lib/leagueMembership';
import { canMergeOwners } from './lib/ownerMergeRules';

export const mergeOwners = mutation({
  args: {
    leagueId: v.id('leagues'),
    survivorOwnerId: v.id('owners'),
    loserOwnerId: v.id('owners'),
    displayName: v.optional(v.string()),
  },
  returns: v.object({
    survivorOwnerId: v.id('owners'),
    teamsMoved: v.number(),
    refsMoved: v.number(),
    claimMoved: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);

    const survivor = await ctx.db.get(args.survivorOwnerId);
    const loser = await ctx.db.get(args.loserOwnerId);
    if (!survivor || survivor.leagueId !== args.leagueId) {
      throw new ConvexError('Survivor Owner not found in this League');
    }
    if (!loser || loser.leagueId !== args.leagueId) {
      throw new ConvexError('Loser Owner not found in this League');
    }

    const survivorClaim = await ctx.db
      .query('claims')
      .withIndex('by_league_and_owner', (q) =>
        q.eq('leagueId', args.leagueId).eq('ownerId', args.survivorOwnerId)
      )
      .unique();
    const loserClaim = await ctx.db
      .query('claims')
      .withIndex('by_league_and_owner', (q) =>
        q.eq('leagueId', args.leagueId).eq('ownerId', args.loserOwnerId)
      )
      .unique();

    const check = canMergeOwners({
      survivorId: args.survivorOwnerId,
      loserId: args.loserOwnerId,
      survivorClaimed: Boolean(survivorClaim),
      loserClaimed: Boolean(loserClaim),
    });
    if (!check.ok) {
      throw new ConvexError(
        check.reason === 'same_owner'
          ? 'Choose two different Owners to merge'
          : 'Both Owners are Claimed — remove one Claim before merging'
      );
    }

    const teams = await ctx.db
      .query('teams')
      .withIndex('by_owner', (q) => q.eq('ownerId', args.loserOwnerId))
      .collect();
    for (const team of teams) {
      await ctx.db.patch(team._id, { ownerId: args.survivorOwnerId });
    }

    const loserRefs = await ctx.db
      .query('ownerProviderRefs')
      .withIndex('by_owner', (q) => q.eq('ownerId', args.loserOwnerId))
      .collect();
    let refsMoved = 0;
    for (const ref of loserRefs) {
      const existing = await ctx.db
        .query('ownerProviderRefs')
        .withIndex('by_league_provider_external', (q) =>
          q
            .eq('leagueId', ref.leagueId)
            .eq('provider', ref.provider)
            .eq('externalId', ref.externalId)
        )
        .unique();
      if (existing && existing.ownerId === args.survivorOwnerId) {
        await ctx.db.delete(ref._id);
        continue;
      }
      await ctx.db.patch(ref._id, { ownerId: args.survivorOwnerId });
      refsMoved += 1;
    }

    let claimMoved = false;
    if (check.moveClaimFromLoser && loserClaim) {
      await ctx.db.patch(loserClaim._id, { ownerId: args.survivorOwnerId });
      claimMoved = true;
    }

    const trimmedName = args.displayName?.trim();
    if (trimmedName && trimmedName.length > 0 && trimmedName !== survivor.displayName) {
      await ctx.db.patch(args.survivorOwnerId, { displayName: trimmedName });
    }

    await ctx.db.delete(args.loserOwnerId);

    return {
      survivorOwnerId: args.survivorOwnerId,
      teamsMoved: teams.length,
      refsMoved,
      claimMoved,
    };
  },
});
