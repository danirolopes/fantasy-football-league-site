import { ConvexError, v } from 'convex/values';
import { internalMutation } from './_generated/server';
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
} from './lib/nflImportValidators';
import { clearSeasonChunkForProvider } from './lib/seasonTeardown';

const sleeperProfile = importProfileForProvider('sleeper');

/**
 * Clear Season children in chunks (keeps Season + Owners).
 * Call until `{ done: true }` before upsertSleeperSeasonTeams.
 */
export const clearSleeperSeasonChildrenChunk = internalMutation({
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
      provider: 'sleeper',
    }),
});

export const upsertSleeperSeasonTeams = internalMutation({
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
      provider: sleeperProfile.provider,
      ownerStrategy: sleeperProfile.ownerStrategy,
    }),
});

export const insertSleeperMatchupBatch = internalMutation({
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

export const insertSleeperDraftBatch = internalMutation({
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

export const setSleeperSyncPointer = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    sleeperExternalLeagueId: v.optional(v.string()),
    sleeperSyncLastSuccessAt: v.optional(v.number()),
    sleeperSyncLastAttemptAt: v.optional(v.number()),
    sleeperSyncLastError: v.optional(v.union(v.string(), v.null())),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    const patch: Record<string, string | number | undefined> = {};
    if (args.sleeperExternalLeagueId !== undefined) {
      patch.sleeperExternalLeagueId = args.sleeperExternalLeagueId;
    }
    if (args.sleeperSyncLastSuccessAt !== undefined) {
      patch.sleeperSyncLastSuccessAt = args.sleeperSyncLastSuccessAt;
    }
    if (args.sleeperSyncLastAttemptAt !== undefined) {
      patch.sleeperSyncLastAttemptAt = args.sleeperSyncLastAttemptAt;
    }
    if (args.sleeperSyncLastError !== undefined) {
      patch.sleeperSyncLastError =
        args.sleeperSyncLastError === null ? undefined : args.sleeperSyncLastError;
    }
    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(args.leagueId, patch);
    }
    return null;
  },
});
