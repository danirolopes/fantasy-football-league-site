/**
 * Archive Season Writer (ADR 0008) — ensure Season, Teams, Matchups, Draft.
 * Owner strategy is injected per Provider import profile.
 */

import { ConvexError, type Infer } from 'convex/values';
import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import {
  importDraftPickValidator,
  importMatchupValidator,
  importTeamValidator,
} from './nflImportValidators';
import { allocateOwnerSlug } from './ownerSlugs';
import type { ArchiveProvider } from './seasonTeardown';

export type ImportTeam = Infer<typeof importTeamValidator>;
export type ImportMatchup = Infer<typeof importMatchupValidator>;
export type ImportDraftPick = Infer<typeof importDraftPickValidator>;

/** How Owners are ensured when writing Teams. */
export type OwnerImportStrategy = 'alwaysInsert' | 'upsertByExternalId';

export type ProviderImportProfile = {
  provider: ArchiveProvider;
  ownerStrategy: OwnerImportStrategy;
};

export function importProfileForProvider(provider: ArchiveProvider): ProviderImportProfile {
  switch (provider) {
    case 'nfl_fantasy':
      return { provider, ownerStrategy: 'alwaysInsert' };
    case 'sleeper':
      return { provider, ownerStrategy: 'upsertByExternalId' };
    case 'espn':
      return { provider, ownerStrategy: 'upsertByExternalId' };
    default: {
      const _exhaustive: never = provider;
      return _exhaustive;
    }
  }
}

async function requireLeague(ctx: MutationCtx, leagueId: Id<'leagues'>) {
  const league = await ctx.db.get(leagueId);
  if (!league) {
    throw new ConvexError('League not found');
  }
  return league;
}

export async function teamMapForSeason(
  ctx: MutationCtx,
  seasonId: Id<'seasons'>
): Promise<Map<string, Id<'teams'>>> {
  const teams = await ctx.db
    .query('teams')
    .withIndex('by_season', (q) => q.eq('seasonId', seasonId))
    .collect();
  return new Map(teams.map((team) => [team.externalTeamId, team._id]));
}

async function ensureOwner(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    provider: ArchiveProvider;
    strategy: OwnerImportStrategy;
    ownerExternalId: string;
    displayName: string;
  }
): Promise<Id<'owners'>> {
  switch (args.strategy) {
    case 'alwaysInsert': {
      const ownerSlug = await allocateOwnerSlug(ctx, args.leagueId, args.displayName);
      const ownerId = await ctx.db.insert('owners', {
        leagueId: args.leagueId,
        displayName: args.displayName,
        slug: ownerSlug,
      });
      await ctx.db.insert('ownerProviderRefs', {
        leagueId: args.leagueId,
        ownerId,
        provider: args.provider,
        externalId: args.ownerExternalId,
      });
      return ownerId;
    }
    case 'upsertByExternalId': {
      const existingRef = await ctx.db
        .query('ownerProviderRefs')
        .withIndex('by_league_provider_external', (q) =>
          q
            .eq('leagueId', args.leagueId)
            .eq('provider', args.provider)
            .eq('externalId', args.ownerExternalId)
        )
        .unique();

      if (existingRef) {
        const owner = await ctx.db.get(existingRef.ownerId);
        if (owner && owner.displayName !== args.displayName) {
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
        provider: args.provider,
        externalId: args.ownerExternalId,
      });
      return ownerId;
    }
    default: {
      const _exhaustive: never = args.strategy;
      return _exhaustive;
    }
  }
}

/**
 * Insert or patch Season row after teardown. Refuses leftover history or Provider mismatch.
 */
export async function ensureSeason(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    year: number;
    provider: ArchiveProvider;
    externalSeasonId: string;
    status: 'complete' | 'in_progress';
  }
): Promise<Id<'seasons'>> {
  await requireLeague(ctx, args.leagueId);

  const existing = await ctx.db
    .query('seasons')
    .withIndex('by_league_and_year', (q) => q.eq('leagueId', args.leagueId).eq('year', args.year))
    .unique();

  if (existing) {
    if (existing.provider !== args.provider) {
      throw new ConvexError(
        `Season ${args.year} already exists for provider ${existing.provider}; refusing ${args.provider} overwrite`
      );
    }
    const leftoverTeams = await ctx.db
      .query('teams')
      .withIndex('by_season', (q) => q.eq('seasonId', existing._id))
      .first();
    const leftoverMatchup = await ctx.db
      .query('matchups')
      .withIndex('by_season', (q) => q.eq('seasonId', existing._id))
      .first();
    if (leftoverTeams || leftoverMatchup) {
      throw new ConvexError(
        `Season ${args.year} still has history — clear Season teardown until done, then retry`
      );
    }
    await ctx.db.patch(existing._id, {
      externalSeasonId: args.externalSeasonId,
      status: args.status,
    });
    return existing._id;
  }

  return await ctx.db.insert('seasons', {
    leagueId: args.leagueId,
    year: args.year,
    provider: args.provider,
    externalSeasonId: args.externalSeasonId,
    status: args.status,
  });
}

export async function writeSeasonTeams(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    year: number;
    provider: ArchiveProvider;
    externalSeasonId: string;
    status: 'complete' | 'in_progress';
    teams: ImportTeam[];
    ownerStrategy: OwnerImportStrategy;
  }
): Promise<{ seasonId: Id<'seasons'>; teamCount: number }> {
  const seasonId = await ensureSeason(ctx, {
    leagueId: args.leagueId,
    year: args.year,
    provider: args.provider,
    externalSeasonId: args.externalSeasonId,
    status: args.status,
  });

  for (const team of args.teams) {
    const ownerId = await ensureOwner(ctx, {
      leagueId: args.leagueId,
      provider: args.provider,
      strategy: args.ownerStrategy,
      ownerExternalId: team.ownerExternalId,
      displayName: team.ownerDisplayName,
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

export async function writeMatchupBatch(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    seasonId: Id<'seasons'>;
    matchups: ImportMatchup[];
  }
): Promise<{ matchupCount: number; lineupSlotCount: number }> {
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
}

export async function writeDraftBatch(
  ctx: MutationCtx,
  args: {
    leagueId: Id<'leagues'>;
    seasonId: Id<'seasons'>;
    draftPicks: ImportDraftPick[];
  }
): Promise<{ draftPickCount: number }> {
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
