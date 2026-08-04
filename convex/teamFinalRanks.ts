import { v } from 'convex/values';
import { internalMutation } from './_generated/server';
import { resolveFinalRanks } from './lib/finalRanks';
import { inferSeasonStatus, isSeasonComplete } from './lib/seasonStatus';

/**
 * Patch Teams missing finalRank using playoff places + regular-season order.
 * Skips in-progress Seasons. Idempotent for complete Seasons.
 */
export const backfillLeagueFinalRanks = internalMutation({
  args: {
    leagueId: v.id('leagues'),
  },
  returns: v.object({
    seasonsProcessed: v.number(),
    teamsPatched: v.number(),
  }),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      return { seasonsProcessed: 0, teamsPatched: 0 };
    }

    const seasons = await ctx.db
      .query('seasons')
      .withIndex('by_league', (q) => q.eq('leagueId', args.leagueId))
      .collect();

    let teamsPatched = 0;
    let seasonsProcessed = 0;
    for (const season of seasons) {
      const teams = await ctx.db
        .query('teams')
        .withIndex('by_season', (q) => q.eq('seasonId', season._id))
        .collect();

      const status = inferSeasonStatus({
        provider: season.provider,
        status: season.status,
        teams,
      });
      if (!isSeasonComplete({ status })) {
        continue;
      }
      seasonsProcessed += 1;

      const resolved = resolveFinalRanks(
        teams.map((team) => ({
          teamId: String(team._id),
          playoffRank: team.finalRank ?? null,
          regularSeasonRank: team.regularSeasonRank ?? null,
        }))
      );

      for (const team of teams) {
        const next = resolved.get(String(team._id));
        if (next === undefined) {
          continue;
        }
        if (team.finalRank === next) {
          continue;
        }
        await ctx.db.patch(team._id, { finalRank: next });
        teamsPatched += 1;
      }
    }

    return { seasonsProcessed, teamsPatched };
  },
});

/**
 * Write inferred `status` on Season rows and strip finalRank from in-progress Seasons
 * (e.g. pre_draft standings that were incorrectly treated as final placements).
 */
export const normalizeIncompleteSeasonPlacements = internalMutation({
  args: {
    leagueId: v.id('leagues'),
  },
  returns: v.object({
    seasonsUpdated: v.number(),
    teamsCleared: v.number(),
  }),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      return { seasonsUpdated: 0, teamsCleared: 0 };
    }

    const seasons = await ctx.db
      .query('seasons')
      .withIndex('by_league', (q) => q.eq('leagueId', args.leagueId))
      .collect();

    let seasonsUpdated = 0;
    let teamsCleared = 0;
    for (const season of seasons) {
      const teams = await ctx.db
        .query('teams')
        .withIndex('by_season', (q) => q.eq('seasonId', season._id))
        .collect();
      const status = inferSeasonStatus({
        provider: season.provider,
        status: season.status,
        teams,
      });

      if (season.status !== status) {
        await ctx.db.patch(season._id, { status });
        seasonsUpdated += 1;
      }

      if (status !== 'in_progress') {
        continue;
      }

      for (const team of teams) {
        if (team.finalRank === undefined) {
          continue;
        }
        const { _id: _teamId, _creationTime: _created, finalRank: _finalRank, ...rest } = team;
        await ctx.db.replace(team._id, rest);
        teamsCleared += 1;
      }
    }

    return { seasonsUpdated, teamsCleared };
  },
});
