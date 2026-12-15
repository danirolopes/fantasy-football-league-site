import { v } from 'convex/values';
import { query, type QueryCtx } from './_generated/server';
import type { Doc, Id } from './_generated/dataModel';
import {
  buildRivalryMatrix,
  computeAllTimeStandings,
  computeAllTimeStandingsHistory,
  computeCampaigns,
  computeMarginBoard,
  computeOwnerCareer,
  computePlacementStandings,
  computeRivalries,
  computeTopScores,
  filterByOwnerId,
  filterMarginsByOwnerIds,
  filterRivalriesToActiveOwners,
  filterSeasonsByProvider,
  ownerIdsForScope,
  rankBestCampaigns,
  rankLopsidedRivalries,
  rankLuckyCampaigns,
  rankUnluckyCampaigns,
  rankWorstCampaigns,
  type AnalyticsMatchup,
  type AnalyticsOwner,
  type AnalyticsOwnerScope,
  type AnalyticsProvider,
  type AnalyticsSeason,
  type AnalyticsTeam,
} from './lib/analyticsMetrics';
import { canBrowseLeagueArchive, optionalAuthUserId } from './lib/leagueArchiveAccess';
import { findOwnerBySlug, ownerPublicSlug } from './lib/ownerSlugs';
import { inferSeasonStatus, isSeasonComplete } from './lib/seasonStatus';
import { providerValidator } from './schema';

const providerFilterValidator = v.union(
  v.literal('all'),
  v.literal('nfl_fantasy'),
  v.literal('sleeper'),
  v.literal('espn')
);

const gatedOrNull = {
  gated: v.object({ access: v.literal('gated') }),
  null: v.null(),
} as const;

const ownerH2HSeriesValidator = v.union(
  v.object({
    opponentOwnerId: v.id('owners'),
    opponentOwnerSlug: v.string(),
    opponentDisplayName: v.string(),
    wins: v.number(),
    losses: v.number(),
    ties: v.number(),
    gamesPlayed: v.number(),
    winPct: v.number(),
  }),
  v.null()
);

/** Stable filter order — only Providers present on the League are returned. */
const PROVIDER_FILTER_ORDER: AnalyticsProvider[] = ['nfl_fantasy', 'sleeper', 'espn'];

function providersFromSeasons(seasons: AnalyticsSeason[]): AnalyticsProvider[] {
  const present = new Set(seasons.map((season) => season.provider));
  return PROVIDER_FILTER_ORDER.filter((provider) => present.has(provider));
}

type HistoryBundle = {
  league: Doc<'leagues'>;
  seasons: AnalyticsSeason[];
  allSeasons: AnalyticsSeason[];
  owners: AnalyticsOwner[];
  ownerSlugById: Map<string, string>;
  teams: AnalyticsTeam[];
  matchups: AnalyticsMatchup[];
  switchedLeague: boolean;
  providers: AnalyticsProvider[];
};

function ownerSlugFromBundle(bundle: HistoryBundle, ownerId: string): string {
  return bundle.ownerSlugById.get(ownerId) ?? 'owner';
}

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
  const providers = providersFromSeasons(allSeasons);
  const switchedLeague = providers.length > 1;

  const ownerDocs = await ctx.db
    .query('owners')
    .withIndex('by_league', (q) => q.eq('leagueId', league._id))
    .collect();
  const owners: AnalyticsOwner[] = ownerDocs.map((o) => ({
    id: o._id,
    displayName: o.displayName,
  }));
  const ownerSlugById = new Map(
    ownerDocs.map((o) => [o._id as string, ownerPublicSlug(o)] as const)
  );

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

  return {
    league,
    seasons,
    allSeasons,
    owners,
    ownerSlugById,
    teams,
    matchups,
    switchedLeague,
    providers,
  };
}

const ownerScopeValidator = v.union(v.literal('active'), v.literal('all_time'));

const fullMetaFields = {
  access: v.literal('full'),
  switchedLeague: v.boolean(),
  providers: v.array(providerValidator),
  providerFilter: providerFilterValidator,
} as const;

const boardMetaFields = {
  ...fullMetaFields,
  scope: ownerScopeValidator,
} as const;

function resolveScope(scope: AnalyticsOwnerScope | undefined): AnalyticsOwnerScope {
  return scope ?? 'active';
}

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
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
    };
  },
});

export const getAllTimeStandings = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
    scope: v.optional(ownerScopeValidator),
  },
  returns: v.union(
    v.object({
      ...boardMetaFields,
      rows: v.array(
        v.object({
          ownerId: v.id('owners'),
          ownerSlug: v.string(),
          displayName: v.string(),
          wins: v.number(),
          losses: v.number(),
          ties: v.number(),
          winPct: v.number(),
          weightedWinPct: v.number(),
          pointsFor: v.number(),
          pointsAgainst: v.number(),
          gamesPlayed: v.number(),
          seasonsPlayed: v.number(),
        })
      ),
      history: v.array(
        v.object({
          year: v.number(),
          championOwnerId: v.union(v.id('owners'), v.null()),
          rows: v.array(
            v.object({
              ownerId: v.id('owners'),
              rank: v.number(),
              wins: v.number(),
              losses: v.number(),
              ties: v.number(),
              weightedWinPct: v.number(),
            })
          ),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const scope = resolveScope(args.scope);
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const ownerIds = ownerIdsForScope(bundle.teams, bundle.seasons, scope);
    const rows = filterByOwnerId(computeAllTimeStandings(bundle), ownerIds).map((row) => ({
      ...row,
      ownerId: row.ownerId as Id<'owners'>,
      ownerSlug: ownerSlugFromBundle(bundle, row.ownerId),
    }));
    const history = computeAllTimeStandingsHistory(bundle, ownerIds).map((snapshot) => ({
      year: snapshot.year,
      championOwnerId: snapshot.championOwnerId as Id<'owners'> | null,
      rows: snapshot.rows.map((row) => ({ ...row, ownerId: row.ownerId as Id<'owners'> })),
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      scope,
      rows,
      history,
    };
  },
});

export const getPlacementStandings = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
    scope: v.optional(ownerScopeValidator),
  },
  returns: v.union(
    v.object({
      ...boardMetaFields,
      rows: v.array(
        v.object({
          ownerId: v.id('owners'),
          ownerSlug: v.string(),
          displayName: v.string(),
          placementPoints: v.number(),
          championships: v.number(),
          seconds: v.number(),
          lasts: v.number(),
          seasonsPlayed: v.number(),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const scope = resolveScope(args.scope);
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const ownerIds = ownerIdsForScope(bundle.teams, bundle.seasons, scope);
    const rows = filterByOwnerId(computePlacementStandings(bundle), ownerIds).map((row) => ({
      ...row,
      ownerId: row.ownerId as Id<'owners'>,
      ownerSlug: ownerSlugFromBundle(bundle, row.ownerId),
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      scope,
      rows,
    };
  },
});

export const getTopScores = query({
  args: {
    slug: v.string(),
    direction: v.union(v.literal('high'), v.literal('low')),
    provider: v.optional(providerFilterValidator),
    scope: v.optional(ownerScopeValidator),
  },
  returns: v.union(
    v.object({
      ...boardMetaFields,
      rows: v.array(
        v.object({
          matchupId: v.id('matchups'),
          seasonYear: v.number(),
          week: v.number(),
          phase: v.union(v.literal('regular'), v.literal('playoff')),
          ownerId: v.id('owners'),
          ownerSlug: v.string(),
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
    const scope = resolveScope(args.scope);
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const ownerIds = ownerIdsForScope(bundle.teams, bundle.seasons, scope);
    const rows = filterByOwnerId(
      computeTopScores(bundle, args.direction, Number.POSITIVE_INFINITY),
      ownerIds
    )
      .slice(0, 10)
      .map((row) => ({
        ...row,
        matchupId: row.matchupId as Id<'matchups'>,
        ownerId: row.ownerId as Id<'owners'>,
        ownerSlug: ownerSlugFromBundle(bundle, row.ownerId),
      }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      scope,
      rows,
    };
  },
});

export const getMarginBoard = query({
  args: {
    slug: v.string(),
    direction: v.union(v.literal('blowout'), v.literal('thin')),
    provider: v.optional(providerFilterValidator),
    scope: v.optional(ownerScopeValidator),
  },
  returns: v.union(
    v.object({
      ...boardMetaFields,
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
    const scope = resolveScope(args.scope);
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const ownerIds = ownerIdsForScope(bundle.teams, bundle.seasons, scope);
    const rows = filterMarginsByOwnerIds(
      computeMarginBoard(bundle, args.direction, Number.POSITIVE_INFINITY),
      ownerIds
    )
      .slice(0, 10)
      .map((row) => ({
        ...row,
        matchupId: row.matchupId as Id<'matchups'>,
        winnerOwnerId: row.winnerOwnerId as Id<'owners'>,
        loserOwnerId: row.loserOwnerId as Id<'owners'>,
      }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      scope,
      rows,
    };
  },
});

const campaignRowValidator = v.object({
  ownerId: v.id('owners'),
  ownerSlug: v.string(),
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
  expectedWins: v.number(),
});

function asCampaignRows(
  rows: ReturnType<typeof rankBestCampaigns>,
  bundle: HistoryBundle
): Array<{
  ownerId: Id<'owners'>;
  ownerSlug: string;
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
  expectedWins: number;
}> {
  return rows.map((row) => ({
    ...row,
    ownerId: row.ownerId as Id<'owners'>,
    ownerSlug: ownerSlugFromBundle(bundle, row.ownerId),
  }));
}

const seasonRecordBoardValidator = v.union(
  v.literal('best'),
  v.literal('worst'),
  v.literal('lucky'),
  v.literal('unlucky')
);

export const getSeasonRecords = query({
  args: {
    slug: v.string(),
    board: seasonRecordBoardValidator,
    provider: v.optional(providerFilterValidator),
    scope: v.optional(ownerScopeValidator),
  },
  returns: v.union(
    v.object({
      ...boardMetaFields,
      board: seasonRecordBoardValidator,
      rows: v.array(campaignRowValidator),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const scope = resolveScope(args.scope);
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const ownerIds = ownerIdsForScope(bundle.teams, bundle.seasons, scope);
    const campaigns = filterByOwnerId(computeCampaigns(bundle), ownerIds);
    const ranked = (() => {
      switch (args.board) {
        case 'best':
          return rankBestCampaigns(campaigns, 10);
        case 'worst':
          return rankWorstCampaigns(campaigns, 10);
        case 'lucky':
          return rankLuckyCampaigns(campaigns, 10);
        case 'unlucky':
          return rankUnluckyCampaigns(campaigns, 10);
        default: {
          const _exhaustive: never = args.board;
          return _exhaustive;
        }
      }
    })();
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      scope,
      board: args.board,
      rows: asCampaignRows(ranked, bundle),
    };
  },
});

const rivalryRowValidator = v.object({
  ownerAId: v.id('owners'),
  ownerASlug: v.string(),
  ownerADisplayName: v.string(),
  ownerBId: v.id('owners'),
  ownerBSlug: v.string(),
  ownerBDisplayName: v.string(),
  wins: v.number(),
  losses: v.number(),
  ties: v.number(),
  winPct: v.number(),
  pointsFor: v.number(),
  pointsAgainst: v.number(),
  gamesPlayed: v.number(),
});

const rivalryMatrixCellValidator = v.union(
  v.object({
    wins: v.number(),
    losses: v.number(),
    ties: v.number(),
    winPct: v.number(),
    gamesPlayed: v.number(),
  }),
  v.null()
);

/** Top-10 most lopsided H2H series (by win% distance from .500); scope filters Owners. */
export const getRivalries = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
    scope: v.optional(ownerScopeValidator),
  },
  returns: v.union(
    v.object({
      ...boardMetaFields,
      rows: v.array(rivalryRowValidator),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const scope = resolveScope(args.scope);
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const ownerIds = ownerIdsForScope(bundle.teams, bundle.seasons, scope);
    const rows = rankLopsidedRivalries(
      filterRivalriesToActiveOwners(computeRivalries(bundle), ownerIds)
    ).map((row) => ({
      ...row,
      ownerAId: row.ownerAId as Id<'owners'>,
      ownerASlug: ownerSlugFromBundle(bundle, row.ownerAId),
      ownerBId: row.ownerBId as Id<'owners'>,
      ownerBSlug: ownerSlugFromBundle(bundle, row.ownerBId),
    }));
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      scope,
      rows,
    };
  },
});

/** H2H record matrix (row Owner’s perspective); axes follow Owner scope. */
export const getRivalryMatrix = query({
  args: {
    slug: v.string(),
    provider: v.optional(providerFilterValidator),
    scope: v.optional(ownerScopeValidator),
  },
  returns: v.union(
    v.object({
      ...boardMetaFields,
      owners: v.array(
        v.object({
          ownerId: v.id('owners'),
          ownerSlug: v.string(),
          displayName: v.string(),
        })
      ),
      rows: v.array(
        v.object({
          ownerId: v.id('owners'),
          ownerSlug: v.string(),
          displayName: v.string(),
          cells: v.array(rivalryMatrixCellValidator),
        })
      ),
    }),
    gatedOrNull.gated,
    gatedOrNull.null
  ),
  handler: async (ctx, args) => {
    const provider = args.provider ?? 'all';
    const scope = resolveScope(args.scope);
    const bundle = await loadHistoryBundle(ctx, args.slug, provider);
    if (bundle === 'missing') {
      return null;
    }
    if (bundle === 'gated') {
      return { access: 'gated' as const };
    }
    const ownerIds = ownerIdsForScope(bundle.teams, bundle.seasons, scope);
    const matrix = buildRivalryMatrix(computeRivalries(bundle), bundle.owners, ownerIds);
    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      scope,
      owners: matrix.owners.map((owner) => ({
        ownerId: owner.ownerId as Id<'owners'>,
        ownerSlug: ownerSlugFromBundle(bundle, owner.ownerId),
        displayName: owner.displayName,
      })),
      rows: matrix.rows.map((row) => ({
        ownerId: row.ownerId as Id<'owners'>,
        ownerSlug: ownerSlugFromBundle(bundle, row.ownerId),
        displayName: row.displayName,
        cells: row.cells,
      })),
    };
  },
});

export const getOwnerCareer = query({
  args: {
    slug: v.string(),
    ownerSlug: v.string(),
    provider: v.optional(providerFilterValidator),
  },
  returns: v.union(
    v.object({
      ...fullMetaFields,
      ownerId: v.id('owners'),
      ownerSlug: v.string(),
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
          teamCount: v.number(),
          wins: v.number(),
          losses: v.number(),
          ties: v.number(),
          winPct: v.number(),
          pointsFor: v.number(),
          pointsAgainst: v.number(),
          luck: v.number(),
          expectedWins: v.number(),
          placementPoints: v.number(),
        })
      ),
      placementTimeline: v.array(
        v.object({
          year: v.number(),
          finalRank: v.union(v.number(), v.null()),
          teamCount: v.number(),
          played: v.boolean(),
        })
      ),
      rivalHighlights: v.object({
        algoz: ownerH2HSeriesValidator,
        fregues: ownerH2HSeriesValidator,
      }),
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
    const owner = await findOwnerBySlug(ctx, bundle.league._id, args.ownerSlug);
    if (!owner) {
      return null;
    }
    const career = computeOwnerCareer({ ...bundle, ownerId: owner._id });
    if (!career) {
      return null;
    }

    type H2HReturn = {
      opponentOwnerId: Id<'owners'>;
      opponentOwnerSlug: string;
      opponentDisplayName: string;
      wins: number;
      losses: number;
      ties: number;
      gamesPlayed: number;
      winPct: number;
    } | null;

    const castSeries = (
      series: {
        opponentOwnerId: string;
        opponentDisplayName: string;
        wins: number;
        losses: number;
        ties: number;
        gamesPlayed: number;
        winPct: number;
      } | null
    ): H2HReturn => {
      if (!series) {
        return null;
      }
      return {
        opponentOwnerId: series.opponentOwnerId as Id<'owners'>,
        opponentOwnerSlug: ownerSlugFromBundle(bundle, series.opponentOwnerId),
        opponentDisplayName: series.opponentDisplayName,
        wins: series.wins,
        losses: series.losses,
        ties: series.ties,
        gamesPlayed: series.gamesPlayed,
        winPct: series.winPct,
      };
    };

    return {
      access: 'full' as const,
      switchedLeague: bundle.switchedLeague,
      providers: bundle.providers,
      providerFilter: provider,
      ownerId: career.ownerId as Id<'owners'>,
      ownerSlug: ownerPublicSlug(owner),
      displayName: career.displayName,
      career: career.career,
      seasons: career.seasons,
      placementTimeline: career.placementTimeline,
      rivalHighlights: {
        algoz: castSeries(career.rivalHighlights.algoz),
        fregues: castSeries(career.rivalHighlights.fregues),
      },
    };
  },
});
