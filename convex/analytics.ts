import { v } from 'convex/values';
import { query, type QueryCtx } from './_generated/server';
import type { Doc, Id } from './_generated/dataModel';
import {
  computeAllTimeStandings,
  computeCampaigns,
  computeMarginBoard,
  computeOwnerCareer,
  computePlacementStandings,
  computeRivalries,
  computeTopScores,
  filterSeasonsByProvider,
  rankBestCampaigns,
  rankLuckyCampaigns,
  rankUnluckyCampaigns,
  rankWorstCampaigns,
  type AnalyticsMatchup,
  type AnalyticsOwner,
  type AnalyticsProvider,
  type AnalyticsSeason,
  type AnalyticsTeam,
} from './lib/analyticsMetrics';
import { canBrowseLeagueArchive, optionalAuthUserId } from './lib/leagueArchiveAccess';
import { inferSeasonStatus, isSeasonComplete } from './lib/seasonStatus';
import { providerValidator } from './schema';

const providerFilterValidator = v.union(
  v.literal('all'),
  v.literal('nfl_fantasy'),
  v.literal('sleeper')
);

const gatedOrNull = {
  gated: v.object({ access: v.literal('gated') }),
  null: v.null(),
} as const;

type HistoryBundle = {
  league: Doc<'leagues'>;
  seasons: AnalyticsSeason[];
  allSeasons: AnalyticsSeason[];
  owners: AnalyticsOwner[];
  teams: AnalyticsTeam[];
  matchups: AnalyticsMatchup[];
  switchedLeague: boolean;
};

async function loadHistoryBundle(
  ctx: QueryCtx,
  slug: string,
  providerFilter: AnalyticsProvider | 'all'
): Promise<'missing' | 'gated' | HistoryBundle> {
  const league = await ctx.db
    .query('leagues')
    .withIndex('by_slug', (q) => q.eq('slug', slug))
    .unique();
  if (!league) {
    return 'missing';
  }

  const userId = await optionalAuthUserId(ctx);
  if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
    return 'gated';
  }

  const seasonDocs = await ctx.db
    .query('seasons')
    .withIndex('by_league', (q) => q.eq('leagueId', league._id))
    .collect();

  const teamDocs = await ctx.db
    .query('teams')
    .withIndex('by_league', (q) => q.eq('leagueId', league._id))
    .collect();
  const teamsBySeason = new Map<Id<'seasons'>, Doc<'teams'>[]>();
  for (const team of teamDocs) {
    const list = teamsBySeason.get(team.seasonId) ?? [];
    list.push(team);
    teamsBySeason.set(team.seasonId, list);
  }

  const completeSeasonIds = new Set<Id<'seasons'>>();
  for (const season of seasonDocs) {
    const status = inferSeasonStatus({
      provider: season.provider,
      status: season.status,
      teams: teamsBySeason.get(season._id) ?? [],
    });
    if (isSeasonComplete({ status })) {
      completeSeasonIds.add(season._id);
    }
  }

  const allSeasons: AnalyticsSeason[] = seasonDocs.map((s) => ({
    id: s._id,
    year: s.year,
    provider: s.provider,
  }));
  const seasons = filterSeasonsByProvider(allSeasons, providerFilter);
  const switchedLeague = new Set(allSeasons.map((s) => s.provider)).size > 1;

  const ownerDocs = await ctx.db
    .query('owners')
    .withIndex('by_league', (q) => q.eq('leagueId', league._id))
    .collect();
  const owners: AnalyticsOwner[] = ownerDocs.map((o) => ({
    id: o._id,
    displayName: o.displayName,
  }));

  const teams: AnalyticsTeam[] = teamDocs.map((t) => ({
    id: t._id,
    seasonId: t.seasonId,
    ownerId: t.ownerId,
    name: t.name,
    logoPath: t.logoPath ?? null,
    finalRank: completeSeasonIds.has(t.seasonId) ? (t.finalRank ?? null) : null,
    pointsFor: t.pointsFor ?? null,
  }));

  const matchupDocs = await ctx.db
    .query('matchups')
    .withIndex('by_league', (q) => q.eq('leagueId', league._id))
    .collect();
  const matchups: AnalyticsMatchup[] = matchupDocs.map((m) => ({
    id: m._id,
    seasonId: m.seasonId,
    week: m.week,
    phase: m.phase,
    teamAId: m.teamAId,
    teamBId: m.teamBId,
    teamAScore: m.teamAScore,
    teamBScore: m.teamBScore,
    winnerTeamId: m.winnerTeamId ?? null,
  }));

  return { league, seasons, allSeasons, owners, teams, matchups, switchedLeague };
}

const fullMetaFields = {
  access: v.literal('full'),
  switchedLeague: v.boolean(),
  providerFilter: providerFilterValidator,
} as const;

export const getHubMeta = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      switchedLeague: v.boolean(),
      providers: v.array(providerValidator),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const bundle = await loadHistoryBundle(ctx, args.slug, 'all');
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const providers = [...new Set(bundle.allSeasons.map((s) => s.provider))];
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers,
    };
  },
});

export const getAllTimeStandings = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      rows: v.array(
        v.object({
          ownerId: v.id('owners'),
          displayName: v.string(),
          wins: v.number(),
          losses: v.number(),
          ties: v.number(),
          winPct: v.number(),
          pointsFor: v.number(),
          pointsAgainst: v.number(),
          gamesPlayed: v.number(),
          seasonsPlayed: v.number(),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const rows = computeAllTimeStandings(bundle).map((row) => ({
      ...row,
      ownerId: row.ownerId as Id<'owners'>,
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providerFilter: provider,
      rows,
    };
  },
});

export const getPlacementStandings = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      rows: v.array(
        v.object({
          ownerId: v.id('owners'),
          displayName: v.string(),
          placementPoints: v.number(),
          championships: v.number(),
          seconds: v.number(),
          seasonsPlayed: v.number(),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const rows = computePlacementStandings(bundle).map((row) => ({
      ...row,
      ownerId: row.ownerId as Id<'owners'>,
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providerFilter: provider,
      rows,
    };
  },
});

export const getTopScores = query({
  args: {
    slug: v.string(),
    direction: v.union(v.literal('high'), v.literal('low')),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      rows: v.array(
        v.object({
          matchupId: v.id('matchups'),
          seasonYear: v.number(),
          week: v.number(),
          phase: v.union(v.literal('regular'), v.literal('playoff')),
          ownerId: v.id('owners'),
          displayName: v.string(),
          teamName: v.string(),
          score: v.number(),
          opponentScore: v.number(),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const rows = computeTopScores(bundle, args.direction, 10).map((row) => ({
      ...row,
      matchupId: row.matchupId as Id<'matchups'>,
      ownerId: row.ownerId as Id<'owners'>,
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providerFilter: provider,
      rows,
    };
  },
});

export const getMarginBoard = query({
  args: {
    slug: v.string(),
    direction: v.union(v.literal('blowout'), v.literal('thin')),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      rows: v.array(
        v.object({
          matchupId: v.id('matchups'),
          seasonYear: v.number(),
          week: v.number(),
          phase: v.union(v.literal('regular'), v.literal('playoff')),
          winnerOwnerId: v.id('owners'),
          winnerDisplayName: v.string(),
          loserOwnerId: v.id('owners'),
          loserDisplayName: v.string(),
          margin: v.number(),
          winnerScore: v.number(),
          loserScore: v.number(),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const rows = computeMarginBoard(bundle, args.direction, 10).map((row) => ({
      ...row,
      matchupId: row.matchupId as Id<'matchups'>,
      winnerOwnerId: row.winnerOwnerId as Id<'owners'>,
      loserOwnerId: row.loserOwnerId as Id<'owners'>,
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providerFilter: provider,
      rows,
    };
  },
});

const campaignRowValidator = v.object({
  ownerId: v.id('owners'),
  displayName: v.string(),
  teamName: v.string(),
  seasonYear: v.number(),
  provider: providerValidator,
  wins: v.number(),
  losses: v.number(),
  ties: v.number(),
  winPct: v.number(),
  pointsFor: v.number(),
  luck: v.number(),
});

function asCampaignRows(rows: ReturnType<typeof rankBestCampaigns>): Array<{
  ownerId: Id<'owners'>;
  displayName: string;
  teamName: string;
  seasonYear: number;
  provider: AnalyticsProvider;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  luck: number;
}> {
  return rows.map((row) => ({
    ...row,
    ownerId: row.ownerId as Id<'owners'>,
  }));
}

export const getSeasonRecords = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      best: v.array(campaignRowValidator),
      worst: v.array(campaignRowValidator),
      lucky: v.array(campaignRowValidator),
      unlucky: v.array(campaignRowValidator),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const campaigns = computeCampaigns(bundle);
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providerFilter: provider,
      best: asCampaignRows(rankBestCampaigns(campaigns, 10)),
      worst: asCampaignRows(rankWorstCampaigns(campaigns, 10)),
      lucky: asCampaignRows(rankLuckyCampaigns(campaigns, 10)),
      unlucky: asCampaignRows(rankUnluckyCampaigns(campaigns, 10)),
    };
  },
});

export const getRivalries = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      rows: v.array(
        v.object({
          ownerAId: v.id('owners'),
          ownerADisplayName: v.string(),
          ownerBId: v.id('owners'),
          ownerBDisplayName: v.string(),
          wins: v.number(),
          losses: v.number(),
          ties: v.number(),
          winPct: v.number(),
          pointsFor: v.number(),
          pointsAgainst: v.number(),
          gamesPlayed: v.number(),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const rows = computeRivalries(bundle).map((row) => ({
      ...row,
      ownerAId: row.ownerAId as Id<'owners'>,
      ownerBId: row.ownerBId as Id<'owners'>,
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providerFilter: provider,
      rows,
    };
  },
});

export const getOwnerCareer = query({
  args: {
    slug: v.string(),
    ownerId: v.id('owners'),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      ownerId: v.id('owners'),
      displayName: v.string(),
      career: v.object({
        wins: v.number(),
        losses: v.number(),
        ties: v.number(),
        winPct: v.number(),
        pointsFor: v.number(),
        pointsAgainst: v.number(),
        gamesPlayed: v.number(),
        seasonsPlayed: v.number(),
        placementPoints: v.number(),
      }),
      seasons: v.array(
        v.object({
          year: v.number(),
          provider: providerValidator,
          teamName: v.string(),
          logoPath: v.union(v.string(), v.null()),
          finalRank: v.union(v.number(), v.null()),
          wins: v.number(),
          losses: v.number(),
          ties: v.number(),
          winPct: v.number(),
          pointsFor: v.number(),
          pointsAgainst: v.number(),
          luck: v.number(),
          placementPoints: v.number(),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const career = computeOwnerCareer({ ...bundle, ownerId: args.ownerId });
    if (!career) {
      return null;
    }
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providerFilter: provider,
      ownerId: career.ownerId as Id<'owners'>,
      displayName: career.displayName,
      career: career.career,
      seasons: career.seasons,
    };
  },
});
