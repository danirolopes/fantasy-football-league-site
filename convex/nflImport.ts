import { ConvexError, v, type Infer } from 'convex/values';
import { internalMutation, mutation, type MutationCtx } from './_generated/server';
import type { Id } from './_generated/dataModel';
import { requireAuthUserId, requirePlatformAdmin } from './lib/auth';
import { authz } from './authz';
import {
  clearSeasonDraftPicks,
  clearSeasonMatchupChunk,
  clearSeasonTeams,
} from './lib/clearSeasonHistory';
import {
  importDraftPickValidator,
  importMatchupValidator,
  importTeamValidator,
} from './lib/nflImportValidators';
import { allocateOwnerSlug } from './lib/ownerSlugs';

type ImportTeam = Infer<typeof importTeamValidator>;
type ImportMatchup = Infer<typeof importMatchupValidator>;
type ImportDraftPick = Infer<typeof importDraftPickValidator>;

/**
 * One chunk of season teardown. Call until `{ done: true }` before re-importing.
 * Order: matchups/slots → draft picks → teams/orphan owners → season row.
 */
async function clearSeasonHistoryChunk(
  ctx: MutationCtx,
  seasonId: Id<'seasons'>
): Promise<{ done: boolean; deletedMatchups: number }> {
  const deletedMatchups = await clearSeasonMatchupChunk(ctx, seasonId);
  if (deletedMatchups > 0) {
    return { done: false, deletedMatchups };
  }

  await clearSeasonDraftPicks(ctx, seasonId);
  const ownerIds = await clearSeasonTeams(ctx, seasonId);

  for (const ownerId of ownerIds) {
    const remainingTeams = await ctx.db
      .query('teams')
      .withIndex('by_owner', (q) => q.eq('ownerId', ownerId))
      .first();
    if (remainingTeams) {
      continue;
    }
    const owner = await ctx.db.get(ownerId);
    if (!owner) {
      continue;
    }
    const refs = await ctx.db
      .query('ownerProviderRefs')
      .withIndex('by_owner', (q) => q.eq('ownerId', ownerId))
      .collect();
    for (const ref of refs) {
      await ctx.db.delete(ref._id);
    }
    const ownerClaims = await ctx.db
      .query('claims')
      .withIndex('by_league_and_owner', (q) =>
        q.eq('leagueId', owner.leagueId).eq('ownerId', ownerId)
      )
      .collect();
    for (const claim of ownerClaims) {
      await ctx.db.delete(claim._id);
    }
    await ctx.db.delete(ownerId);
  }

  await ctx.db.delete(seasonId);
  return { done: true, deletedMatchups: 0 };
}

async function requireLeague(ctx: MutationCtx, leagueId: Id<'leagues'>) {
  const league = await ctx.db.get(leagueId);
  if (!league) {
    throw new ConvexError('League not found');
  }
  return league;
}

async function teamMapForSeason(ctx: MutationCtx, seasonId: Id<'seasons'>) {
  const teams = await ctx.db
    .query('teams')
    .withIndex('by_season', (q) => q.eq('seasonId', seasonId))
    .collect();
  return new Map(teams.map((team) => [team.externalTeamId, team._id]));
}

async function upsertSeasonTeams(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    year: number;
    externalSeasonId: string;
    teams: ImportTeam[];
  }
) {
  await requireLeague(ctx, args.leagueId);

  const existing = await ctx.db
    .query('seasons')
    .withIndex('by_league_and_year', (q) => q.eq('leagueId', args.leagueId).eq('year', args.year))
    .unique();
  if (existing) {
    throw new ConvexError(
      `Season ${args.year} already exists — clear it with clearNflSeasonChunk until done, then retry`
    );
  }

  const seasonId = await ctx.db.insert('seasons', {
    leagueId: args.leagueId,
    year: args.year,
    provider: 'nfl_fantasy',
    externalSeasonId: args.externalSeasonId,
    status: 'complete',
  });

  for (const team of args.teams) {
    const ownerSlug = await allocateOwnerSlug(ctx, args.leagueId, team.ownerDisplayName);
    const ownerId = await ctx.db.insert('owners', {
      leagueId: args.leagueId,
      displayName: team.ownerDisplayName,
      slug: ownerSlug,
    });
    await ctx.db.insert('ownerProviderRefs', {
      leagueId: args.leagueId,
      ownerId,
      provider: 'nfl_fantasy',
      externalId: team.ownerExternalId,
    });

    await ctx.db.insert('teams', {
      leagueId: args.leagueId,
      seasonId,
      ownerId,
      name: team.name,
      logoPath: team.logoPath ?? undefined,
      externalTeamId: team.externalTeamId,
      regularSeasonRank: team.regularSeasonRank ?? undefined,
      regularSeasonWins: team.regularSeasonWins ?? undefined,
      regularSeasonLosses: team.regularSeasonLosses ?? undefined,
      regularSeasonTies: team.regularSeasonTies ?? undefined,
      pointsFor: team.pointsFor ?? undefined,
      pointsAgainst: team.pointsAgainst ?? undefined,
      finalRank: team.finalRank ?? undefined,
      moves: team.moves ?? undefined,
      trades: team.trades ?? undefined,
    });
  }

  return { seasonId, teamCount: args.teams.length };
}

async function insertMatchupBatch(
  ctx: MutationCtx,
  args: { leagueId: Id<'leagues'>; seasonId: Id<'seasons'>; matchups: ImportMatchup[] }
) {
  await requireLeague(ctx, args.leagueId);
  const season = await ctx.db.get(args.seasonId);
  if (!season || season.leagueId !== args.leagueId) {
    throw new ConvexError('Season not found for League');
  }

  const teamIdByExternal = await teamMapForSeason(ctx, args.seasonId);
  let lineupSlotCount = 0;

  for (const matchup of args.matchups) {
    const winnerTeamId = teamIdByExternal.get(matchup.winnerExternalTeamId);
    const loserTeamId = teamIdByExternal.get(matchup.loserExternalTeamId);
    if (!winnerTeamId || !loserTeamId) {
      throw new ConvexError(
        `Unknown team in matchup week ${matchup.week}: ${matchup.winnerExternalTeamId} vs ${matchup.loserExternalTeamId}`
      );
    }

    const matchupId = await ctx.db.insert('matchups', {
      leagueId: args.leagueId,
      seasonId: args.seasonId,
      week: matchup.week,
      phase: matchup.phase,
      teamAId: winnerTeamId,
      teamBId: loserTeamId,
      teamAScore: matchup.winnerScore,
      teamBScore: matchup.loserScore,
      winnerTeamId,
    });

    for (const slot of matchup.slots) {
      const teamId = teamIdByExternal.get(slot.externalTeamId);
      if (!teamId) {
        throw new ConvexError(`Unknown team for lineup slot: ${slot.externalTeamId}`);
      }
      await ctx.db.insert('lineupSlots', {
        leagueId: args.leagueId,
        seasonId: args.seasonId,
        matchupId,
        teamId,
        slot: slot.slot,
        playerId: slot.playerId,
        playerName: slot.playerName,
        playerPosition: slot.playerPosition,
        points: slot.points,
        status: slot.status,
      });
      lineupSlotCount += 1;
    }
  }

  return { matchupCount: args.matchups.length, lineupSlotCount };
}

async function insertDraftBatch(
  ctx: MutationCtx,
  args: { leagueId: Id<'leagues'>; seasonId: Id<'seasons'>; draftPicks: ImportDraftPick[] }
) {
  await requireLeague(ctx, args.leagueId);
  const season = await ctx.db.get(args.seasonId);
  if (!season || season.leagueId !== args.leagueId) {
    throw new ConvexError('Season not found for League');
  }

  const teamIdByExternal = await teamMapForSeason(ctx, args.seasonId);
  for (const pick of args.draftPicks) {
    const teamId = teamIdByExternal.get(pick.externalTeamId);
    if (!teamId) {
      throw new ConvexError(`Unknown team for draft pick: ${pick.externalTeamId}`);
    }
    await ctx.db.insert('draftPicks', {
      leagueId: args.leagueId,
      seasonId: args.seasonId,
      teamId,
      round: pick.round,
      pickInRound: pick.pickInRound,
      pickOverall: pick.pickOverall,
      playerId: pick.playerId,
      playerName: pick.playerName,
      playerPosition: pick.playerPosition,
    });
  }

  return { draftPickCount: args.draftPicks.length };
}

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
  handler: async (ctx, args) => {
    await requireLeague(ctx, args.leagueId);
    const existing = await ctx.db
      .query('seasons')
      .withIndex('by_league_and_year', (q) => q.eq('leagueId', args.leagueId).eq('year', args.year))
      .unique();
    if (!existing) {
      return { done: true, deletedMatchups: 0, existed: false };
    }
    const result = await clearSeasonHistoryChunk(ctx, existing._id);
    return { ...result, existed: true };
  },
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
  handler: async (ctx, args) => upsertSeasonTeams(ctx, args),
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
  handler: async (ctx, args) => insertMatchupBatch(ctx, args),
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
  handler: async (ctx, args) => insertDraftBatch(ctx, args),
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
    return await upsertSeasonTeams(ctx, args);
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
    return await insertMatchupBatch(ctx, args);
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
    return await insertDraftBatch(ctx, args);
  },
});
