import { ConvexError, v } from 'convex/values';
import { internalMutation, type MutationCtx } from './_generated/server';
import type { Id } from './_generated/dataModel';
import {
  clearSeasonDraftPicks,
  clearSeasonMatchupChunk,
  clearSeasonTeams,
} from './lib/clearSeasonHistory';
import {
  importDraftPickValidator,
  importTeamValidator,
  sleeperImportMatchupValidator,
} from './lib/sleeperImportValidators';
import { allocateOwnerSlug } from './lib/ownerSlugs';

async function requireLeague(ctx: MutationCtx, leagueId: Id<'leagues'>) {
  const league = await ctx.db.get(leagueId);
  if (!league) {
    throw new ConvexError('League not found');
  }
  return league;
}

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
  handler: async (ctx, args) => {
    await requireLeague(ctx, args.leagueId);
    const season = await ctx.db
      .query('seasons')
      .withIndex('by_league_and_year', (q) => q.eq('leagueId', args.leagueId).eq('year', args.year))
      .unique();
    if (!season) {
      return { done: true, deletedMatchups: 0, existed: false };
    }
    if (season.provider !== 'sleeper') {
      throw new ConvexError(`Season ${args.year} is ${season.provider}; refusing Sleeper clear`);
    }

    const deletedMatchups = await clearSeasonMatchupChunk(ctx, season._id);
    if (deletedMatchups > 0) {
      return { done: false, deletedMatchups, existed: true };
    }

    await clearSeasonDraftPicks(ctx, season._id);
    await clearSeasonTeams(ctx, season._id);
    return { done: true, deletedMatchups: 0, existed: true };
  },
});

async function upsertOwnerBySleeperUserId(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    ownerExternalId: string;
    displayName: string;
  }
): Promise<Id<'owners'>> {
  const existingRef = await ctx.db
    .query('ownerProviderRefs')
    .withIndex('by_league_provider_external', (q) =>
      q
        .eq('leagueId', args.leagueId)
        .eq('provider', 'sleeper')
        .eq('externalId', args.ownerExternalId)
    )
    .unique();

  if (existingRef) {
    const owner = await ctx.db.get(existingRef.ownerId);
    if (owner && owner.displayName !== args.displayName) {
      // Keep slug stable across provider display-name syncs.
      await ctx.db.patch(owner._id, { displayName: args.displayName });
    }
    if (owner && !owner.slug) {
      const slug = await allocateOwnerSlug(ctx, args.leagueId, owner.displayName, owner._id);
      await ctx.db.patch(owner._id, { slug });
    }
    return existingRef.ownerId;
  }

  const slug = await allocateOwnerSlug(ctx, args.leagueId, args.displayName);
  const ownerId = await ctx.db.insert('owners', {
    leagueId: args.leagueId,
    displayName: args.displayName,
    slug,
  });
  await ctx.db.insert('ownerProviderRefs', {
    leagueId: args.leagueId,
    ownerId,
    provider: 'sleeper',
    externalId: args.ownerExternalId,
  });
  return ownerId;
}

async function teamMapForSeason(ctx: MutationCtx, seasonId: Id<'seasons'>) {
  const teams = await ctx.db
    .query('teams')
    .withIndex('by_season', (q) => q.eq('seasonId', seasonId))
    .collect();
  return new Map(teams.map((team) => [team.externalTeamId, team._id]));
}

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
  handler: async (ctx, args) => {
    await requireLeague(ctx, args.leagueId);

    let season = await ctx.db
      .query('seasons')
      .withIndex('by_league_and_year', (q) => q.eq('leagueId', args.leagueId).eq('year', args.year))
      .unique();

    if (season) {
      const existingSeason = season;
      if (existingSeason.provider !== 'sleeper') {
        throw new ConvexError(
          `Season ${args.year} already exists for provider ${existingSeason.provider}; refusing Sleeper overwrite`
        );
      }
      const leftoverTeams = await ctx.db
        .query('teams')
        .withIndex('by_season', (q) => q.eq('seasonId', existingSeason._id))
        .first();
      const leftoverMatchup = await ctx.db
        .query('matchups')
        .withIndex('by_season', (q) => q.eq('seasonId', existingSeason._id))
        .first();
      if (leftoverTeams || leftoverMatchup) {
        throw new ConvexError(
          `Season ${args.year} still has history — clearSleeperSeasonChildrenChunk until done, then retry`
        );
      }
      await ctx.db.patch(existingSeason._id, {
        externalSeasonId: args.externalSeasonId,
        status: args.status,
      });
    } else {
      const seasonId = await ctx.db.insert('seasons', {
        leagueId: args.leagueId,
        year: args.year,
        provider: 'sleeper',
        externalSeasonId: args.externalSeasonId,
        status: args.status,
      });
      season = await ctx.db.get(seasonId);
      if (!season) {
        throw new ConvexError('Failed to create Season');
      }
    }

    for (const team of args.teams) {
      const ownerId = await upsertOwnerBySleeperUserId(ctx, {
        leagueId: args.leagueId,
        ownerExternalId: team.ownerExternalId,
        displayName: team.ownerDisplayName,
      });

      await ctx.db.insert('teams', {
        leagueId: args.leagueId,
        seasonId: season._id,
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

    return { seasonId: season._id, teamCount: args.teams.length };
  },
});

export const insertSleeperMatchupBatch = internalMutation({
  args: {
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    matchups: v.array(sleeperImportMatchupValidator),
  },
  returns: v.object({
    matchupCount: v.number(),
    lineupSlotCount: v.number(),
  }),
  handler: async (ctx, args) => {
    await requireLeague(ctx, args.leagueId);
    const season = await ctx.db.get(args.seasonId);
    if (!season || season.leagueId !== args.leagueId) {
      throw new ConvexError('Season not found for League');
    }

    const teamIdByExternal = await teamMapForSeason(ctx, args.seasonId);
    let lineupSlotCount = 0;

    for (const matchup of args.matchups) {
      const teamAId = teamIdByExternal.get(matchup.teamAExternalTeamId);
      const teamBId = teamIdByExternal.get(matchup.teamBExternalTeamId);
      if (!teamAId || !teamBId) {
        throw new ConvexError(
          `Unknown team in matchup week ${matchup.week}: ${matchup.teamAExternalTeamId} vs ${matchup.teamBExternalTeamId}`
        );
      }

      const winnerTeamId =
        matchup.winnerExternalTeamId === null
          ? undefined
          : teamIdByExternal.get(matchup.winnerExternalTeamId);

      const matchupId = await ctx.db.insert('matchups', {
        leagueId: args.leagueId,
        seasonId: args.seasonId,
        week: matchup.week,
        phase: matchup.phase,
        teamAId,
        teamBId,
        teamAScore: matchup.teamAScore,
        teamBScore: matchup.teamBScore,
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
  },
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
  handler: async (ctx, args) => {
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
  },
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
    await requireLeague(ctx, args.leagueId);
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
