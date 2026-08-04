import { ConvexError, v } from 'convex/values';
import { internalMutation, mutation, query } from './_generated/server';
import type { Id } from './_generated/dataModel';
import { requireUserId } from './lib/auth';
import { isLeagueAdmin, requireLeagueAdminOrPlatformAdmin } from './lib/leagueMembership';
import { canMergeOwnerGroup } from './lib/ownerMergeRules';
import { allocateOwnerSlug, ownerPublicSlug } from './lib/ownerSlugs';

export const listOwnersForMerge = query({
  args: { leagueId: v.id('leagues') },
  returns: v.union(
    v.object({
      owners: v.array(
        v.object({
          ownerId: v.id('owners'),
          displayName: v.string(),
          ownerSlug: v.string(),
          sampleTeamName: v.union(v.string(), v.null()),
          sampleTeamYear: v.union(v.number(), v.null()),
          seasonsPlayed: v.number(),
          claimed: v.boolean(),
        })
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      return null;
    }

    const userId = await requireUserId(ctx);
    if (!(await isLeagueAdmin(ctx, league.organizationId, userId))) {
      return null;
    }

    const [seasons, owners, teams, claims] = await Promise.all([
      ctx.db
        .query('seasons')
        .withIndex('by_league', (q) => q.eq('leagueId', args.leagueId))
        .collect(),
      ctx.db
        .query('owners')
        .withIndex('by_league', (q) => q.eq('leagueId', args.leagueId))
        .collect(),
      ctx.db
        .query('teams')
        .withIndex('by_league', (q) => q.eq('leagueId', args.leagueId))
        .collect(),
      ctx.db
        .query('claims')
        .withIndex('by_league_and_owner', (q) => q.eq('leagueId', args.leagueId))
        .collect(),
    ]);

    const yearBySeasonId = new Map(seasons.map((season) => [season._id, season.year] as const));
    const claimedOwnerIds = new Set(claims.map((claim) => String(claim.ownerId)));

    const teamsByOwner = new Map<string, typeof teams>();
    for (const team of teams) {
      const key = String(team.ownerId);
      const list = teamsByOwner.get(key);
      if (list) {
        list.push(team);
      } else {
        teamsByOwner.set(key, [team]);
      }
    }

    const rows = owners
      .map((owner) => {
        const ownerTeams = (teamsByOwner.get(String(owner._id)) ?? []).toSorted(
          (a, b) => (yearBySeasonId.get(b.seasonId) ?? 0) - (yearBySeasonId.get(a.seasonId) ?? 0)
        );
        const sample = ownerTeams[0];
        return {
          ownerId: owner._id,
          displayName: owner.displayName,
          ownerSlug: ownerPublicSlug(owner),
          sampleTeamName: sample?.name ?? null,
          sampleTeamYear: sample ? (yearBySeasonId.get(sample.seasonId) ?? null) : null,
          seasonsPlayed: ownerTeams.length,
          claimed: claimedOwnerIds.has(String(owner._id)),
        };
      })
      .toSorted((a, b) => a.displayName.localeCompare(b.displayName));

    return { owners: rows };
  },
});

export const mergeOwners = mutation({
  args: {
    leagueId: v.id('leagues'),
    survivorOwnerId: v.id('owners'),
    loserOwnerIds: v.array(v.id('owners')),
    displayName: v.optional(v.string()),
  },
  returns: v.object({
    survivorOwnerId: v.id('owners'),
    ownersMerged: v.number(),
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
    if (!survivor || survivor.leagueId !== args.leagueId) {
      throw new ConvexError('Survivor Owner not found in this League');
    }

    const uniqueLoserIds = [...new Set(args.loserOwnerIds.map(String))].filter(
      (id) => id !== String(args.survivorOwnerId)
    ) as Id<'owners'>[];

    if (uniqueLoserIds.length === 0) {
      throw new ConvexError('Choose at least one different Owner to merge');
    }

    const losers = [];
    for (const loserId of uniqueLoserIds) {
      const loser = await ctx.db.get(loserId);
      if (!loser || loser.leagueId !== args.leagueId) {
        throw new ConvexError('Owner to merge not found in this League');
      }
      losers.push(loser);
    }

    const claims = await ctx.db
      .query('claims')
      .withIndex('by_league_and_owner', (q) => q.eq('leagueId', args.leagueId))
      .collect();
    const claimByOwnerId = new Map(claims.map((claim) => [String(claim.ownerId), claim] as const));
    const claimedOwnerIds = [...claimByOwnerId.keys()];

    const check = canMergeOwnerGroup({
      survivorId: args.survivorOwnerId,
      loserIds: uniqueLoserIds,
      claimedOwnerIds,
    });
    if (!check.ok) {
      throw new ConvexError(
        check.reason === 'both_claimed'
          ? 'More than one Claimed Owner in this merge — remove Claims until only one remains'
          : 'Choose at least one different Owner to merge'
      );
    }

    let teamsMoved = 0;
    let refsMoved = 0;
    let claimMoved = false;

    for (const loser of losers) {
      const teams = await ctx.db
        .query('teams')
        .withIndex('by_owner', (q) => q.eq('ownerId', loser._id))
        .collect();
      for (const team of teams) {
        await ctx.db.patch(team._id, { ownerId: args.survivorOwnerId });
      }
      teamsMoved += teams.length;

      const loserRefs = await ctx.db
        .query('ownerProviderRefs')
        .withIndex('by_owner', (q) => q.eq('ownerId', loser._id))
        .collect();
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

      if (check.moveClaimFromLoserIds.includes(String(loser._id))) {
        const loserClaim = claimByOwnerId.get(String(loser._id));
        if (loserClaim) {
          await ctx.db.patch(loserClaim._id, { ownerId: args.survivorOwnerId });
          claimMoved = true;
        }
      }

      await ctx.db.delete(loser._id);
    }

    const trimmedName = args.displayName?.trim();
    if (trimmedName && trimmedName.length > 0 && trimmedName !== survivor.displayName) {
      const slug = await allocateOwnerSlug(ctx, args.leagueId, trimmedName, args.survivorOwnerId);
      await ctx.db.patch(args.survivorOwnerId, { displayName: trimmedName, slug });
    } else if (!survivor.slug) {
      const slug = await allocateOwnerSlug(
        ctx,
        args.leagueId,
        survivor.displayName,
        args.survivorOwnerId
      );
      await ctx.db.patch(args.survivorOwnerId, { slug });
    }

    return {
      survivorOwnerId: args.survivorOwnerId,
      ownersMerged: losers.length,
      teamsMoved,
      refsMoved,
      claimMoved,
    };
  },
});

/** One-shot: assign unique `slug` on every Owner missing one. */
export const backfillOwnerSlugs = internalMutation({
  args: {},
  returns: v.object({ updated: v.number() }),
  handler: async (ctx) => {
    const owners = await ctx.db.query('owners').collect();
    const byLeague = new Map<Id<'leagues'>, typeof owners>();
    for (const owner of owners) {
      const list = byLeague.get(owner.leagueId) ?? [];
      list.push(owner);
      byLeague.set(owner.leagueId, list);
    }

    let updated = 0;
    for (const [leagueId, leagueOwners] of byLeague) {
      for (const owner of leagueOwners.toSorted((a, b) =>
        a.displayName.localeCompare(b.displayName)
      )) {
        if (owner.slug) {
          continue;
        }
        const slug = await allocateOwnerSlug(ctx, leagueId, owner.displayName, owner._id);
        await ctx.db.patch(owner._id, { slug });
        updated += 1;
      }
    }
    return { updated };
  },
});
