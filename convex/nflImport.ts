import { v } from 'convex/values';
import { internalMutation, mutation } from './_generated/server';
import { requireAuthUserId, requirePlatformAdmin } from './lib/auth';
import { authz } from './authz';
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

const nflProfile = importProfileForProvider('nfl_fantasy');

export const clearNflSeasonChunk = internalMutation({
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
      provider: 'nfl_fantasy',
    }),
});

export const importNflSeasonTeams = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    year: v.number(),
    externalSeasonId: v.string(),
    teams: v.array(importTeamValidator),
  },
  returns: v.object({
    seasonId: v.id('seasons'),
    teamCount: v.number(),
  }),
  handler: async (ctx, args) =>
    writeSeasonTeams(ctx, {
      ...args,
      provider: nflProfile.provider,
      status: 'complete',
      ownerStrategy: nflProfile.ownerStrategy,
    }),
});

export const importNflMatchupBatch = internalMutation({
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

export const importNflDraftBatch = internalMutation({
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

/** Authenticated Platform Admin variants (optional UI trigger). */
export const importNflSeasonTeamsAsAdmin = mutation({
  args: {
    leagueId: v.id('leagues'),
    year: v.number(),
    externalSeasonId: v.string(),
    teams: v.array(importTeamValidator),
  },
  returns: v.object({
    seasonId: v.id('seasons'),
    teamCount: v.number(),
  }),
  handler: async (ctx, args) => {
    const adminId = await requireAuthUserId(ctx);
    await requirePlatformAdmin(ctx, adminId);
    await authz.require(ctx, adminId, 'platform:manageAllOrgs');
    return await writeSeasonTeams(ctx, {
      ...args,
      provider: nflProfile.provider,
      status: 'complete',
      ownerStrategy: nflProfile.ownerStrategy,
    });
  },
});

export const importNflMatchupBatchAsAdmin = mutation({
  args: {
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    matchups: v.array(importMatchupValidator),
  },
  returns: v.object({
    matchupCount: v.number(),
    lineupSlotCount: v.number(),
  }),
  handler: async (ctx, args) => {
    const adminId = await requireAuthUserId(ctx);
    await requirePlatformAdmin(ctx, adminId);
    await authz.require(ctx, adminId, 'platform:manageAllOrgs');
    return await writeMatchupBatch(ctx, args);
  },
});

export const importNflDraftBatchAsAdmin = mutation({
  args: {
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    draftPicks: v.array(importDraftPickValidator),
  },
  returns: v.object({
    draftPickCount: v.number(),
  }),
  handler: async (ctx, args) => {
    const adminId = await requireAuthUserId(ctx);
    await requirePlatformAdmin(ctx, adminId);
    await authz.require(ctx, adminId, 'platform:manageAllOrgs');
    return await writeDraftBatch(ctx, args);
  },
});
