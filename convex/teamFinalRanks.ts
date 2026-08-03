import { v } from 'convex/values';
import { internalMutation } from './_generated/server';
import { resolveFinalRanks } from './lib/finalRanks';

/**
 * Patch Teams missing finalRank using playoff places + regular-season order.
 * Idempotent: already-complete seasons are left unchanged.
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
    for (const season of seasons) {
      const teams = await ctx.db
        .query('teams')
        .withIndex('by_season', (q) => q.eq('seasonId', season._id))
        .collect();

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

    return { seasonsProcessed: seasons.length, teamsPatched };
  },
});
