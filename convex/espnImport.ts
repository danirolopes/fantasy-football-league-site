import { ConvexError, v } from 'convex/values';
import { internalMutation, internalQuery } from './_generated/server';
import {
  importProfileForProvider,
  writeDraftBatch,
  writeMatchupBatch,
  writeSeasonTeams,
} from './lib/archiveSeasonWriter';
import {
  importDraftPickValidator,
  importMatchupValidator,
  importTeamValidator,
} from './lib/espnImportValidators';
import { clearSeasonChunkForProvider } from './lib/seasonTeardown';
import { providerValidator } from './schema';

const espnProfile = importProfileForProvider('espn');

/**
 * Clear Season children in chunks (keeps Season + Owners).
 * Call until `{ done: true }` before upsertEspnSeasonTeams.
 * ESPN history import preflights overlap and refuses years that already exist —
 * this clear path is for same-provider recovery only.
 */
export const clearEspnSeasonChildrenChunk = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    year: v.number(),
  },
  returns: v.object({
    done: v.boolean(),
    deletedMatchups: v.number(),
    existed: v.boolean(),
  }),
  handler: async (ctx, args) =>
    clearSeasonChunkForProvider(ctx, {
      leagueId: args.leagueId,
      year: args.year,
      provider: 'espn',
    }),
});

export const upsertEspnSeasonTeams = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    year: v.number(),
    externalSeasonId: v.string(),
    status: v.union(v.literal('complete'), v.literal('in_progress')),
    teams: v.array(importTeamValidator),
  },
  returns: v.object({
    seasonId: v.id('seasons'),
    teamCount: v.number(),
  }),
  handler: async (ctx, args) =>
    writeSeasonTeams(ctx, {
      ...args,
      provider: espnProfile.provider,
      ownerStrategy: espnProfile.ownerStrategy,
    }),
});

export const insertEspnMatchupBatch = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    matchups: v.array(importMatchupValidator),
  },
  returns: v.object({
    matchupCount: v.number(),
    lineupSlotCount: v.number(),
  }),
  handler: async (ctx, args) => writeMatchupBatch(ctx, args),
});

export const insertEspnDraftBatch = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    draftPicks: v.array(importDraftPickValidator),
  },
  returns: v.object({
    draftPickCount: v.number(),
  }),
  handler: async (ctx, args) => writeDraftBatch(ctx, args),
});

export const setEspnLeaguePointer = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    espnExternalLeagueId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await ctx.db.patch(args.leagueId, {
      espnExternalLeagueId: args.espnExternalLeagueId,
    });
    return null;
  },
});

/** Years that already have a Season row (any Provider) — used for fail-on-overlap. */
export const listSeasonYearsForLeague = internalQuery({
  args: { leagueId: v.id('leagues') },
  returns: v.array(
    v.object({
      year: v.number(),
      provider: providerValidator,
    })
  ),
  handler: async (ctx, args) => {
    const seasons = await ctx.db
      .query('seasons')
      .withIndex('by_league', (q) => q.eq('leagueId', args.leagueId))
      .collect();
    return seasons.map((season) => ({
      year: season.year,
      provider: season.provider,
    }));
  },
});
