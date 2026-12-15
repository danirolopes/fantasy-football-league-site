import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import type { Id } from './_generated/dataModel';
import { authz } from './authz';
import { requireAuthUserId, requirePlatformAdmin } from './lib/auth';
import {
  createLeagueSchema,
  parseOrThrow,
  slugifyOrganizationName,
  updateLeagueProfileSchema,
} from './lib/forms';
import { generateInviteToken } from './lib/inviteToken';
import {
  campaignLuck,
  PLAYOFF_APPEARANCE_POINTS,
  placementPointsForRank,
  playoffTeamIds,
  teamRecordFromMatchups,
  winPct,
  type AnalyticsMatchup,
} from './lib/analyticsMetrics';
import { teamMatchupResult } from './lib/matchupOutcome';
import { canBrowseLeagueArchive, optionalAuthUserId } from './lib/leagueArchiveAccess';
import { requireLeagueAdminOrPlatformAdmin } from './lib/leagueMembership';
import { findOwnerBySlug, ownerPublicSlug } from './lib/ownerSlugs';
import { inferSeasonStatus, isSeasonComplete } from './lib/seasonStatus';
import { resolveEspnStoredSlotLabel } from './lib/espnImport';
import { tenantsClient } from './lib/tenantsClient';
import {
  leagueVisibilityValidator,
  lineupStatusValidator,
  matchupPhaseValidator,
  providerValidator,
} from './schema';

const publicLeagueSummary = v.object({
  _id: v.id('leagues'),
  slug: v.string(),
  name: v.string(),
  visibility: leagueVisibilityValidator,
  paletteKey: v.string(),
  motto: v.optional(v.string()),
  seasonCount: v.optional(v.number()),
  ownerCount: v.optional(v.number()),
  firstSeasonYear: v.optional(v.number()),
  lastSeasonYear: v.optional(v.number()),
});

const sleeperSyncMetaValidator = v.object({
  sleeperExternalLeagueId: v.union(v.string(), v.null()),
  sleeperSyncLastSuccessAt: v.union(v.number(), v.null()),
});

/** Platform Admin: create Organization + League metadata (public by default). */
export const provisionLeague = mutation({
  args: {
    name: v.string(),
    slug: v.optional(v.string()),
    paletteKey: v.optional(v.string()),
    visibility: v.optional(leagueVisibilityValidator),
  },
  returns: v.object({
    organizationId: v.string(),
    leagueId: v.id('leagues'),
    slug: v.string(),
  }),
  handler: async (ctx, args) => {
    const adminId = await requireAuthUserId(ctx);
    await requirePlatformAdmin(ctx, adminId);
    await authz.require(ctx, adminId, 'platform:manageAllOrgs');

    const parsed = parseOrThrow(createLeagueSchema, {
      name: args.name,
      slug: args.slug ?? '',
    });
    const slug = parsed.slug || slugifyOrganizationName(parsed.name);

    const existingLeague = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', slug))
      .unique();
    if (existingLeague) {
      throw new ConvexError(`League slug already exists: ${slug}`);
    }

    const existingOrg = await tenantsClient.getOrganizationBySlug(ctx, slug);
    const organizationId =
      existingOrg?._id ??
      (await tenantsClient.createOrganization(ctx, adminId, parsed.name, { slug }));

    const leagueId = await ctx.db.insert('leagues', {
      organizationId,
      slug,
      name: parsed.name,
      visibility: args.visibility ?? 'public',
      paletteKey: args.paletteKey ?? 'wyml',
      inviteToken: generateInviteToken(),
    });

    return { organizationId, leagueId, slug };
  },
});

export const listPublicLeagues = query({
  args: {},
  returns: v.array(publicLeagueSummary),
  handler: async (ctx) => {
    const leagues = await ctx.db
      .query('leagues')
      .withIndex('by_visibility', (q) => q.eq('visibility', 'public'))
      .collect();
    return await Promise.all(
      leagues.map(async (league) => {
        const [seasons, owners] = await Promise.all([
          ctx.db
            .query('seasons')
            .withIndex('by_league', (q) => q.eq('leagueId', league._id))
            .collect(),
          ctx.db
            .query('owners')
            .withIndex('by_league', (q) => q.eq('leagueId', league._id))
            .collect(),
        ]);
        const years = seasons.map((season) => season.year).toSorted((a, b) => a - b);
        return {
          _id: league._id,
          slug: league.slug,
          name: league.name,
          visibility: league.visibility,
          paletteKey: league.paletteKey,
          motto: league.motto,
          seasonCount: seasons.length,
          ownerCount: owners.length,
          firstSeasonYear: years[0],
          lastSeasonYear: years[years.length - 1],
        };
      })
    );
  },
});

/** Signed-in Member's Leagues (oldest membership first for redirect fallback). */
export const listMyLeagues = query({
  args: {},
  returns: v.array(publicLeagueSummary),
  handler: async (ctx) => {
    const userId = await optionalAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const organizations = await tenantsClient.listOrganizations(ctx, userId);
    const leagues = [];
    for (const organization of organizations) {
      const league = await ctx.db
        .query('leagues')
        .withIndex('by_organization', (q) => q.eq('organizationId', organization._id))
        .unique();
      if (!league) {
        continue;
      }
      leagues.push({
        _id: league._id,
        slug: league.slug,
        name: league.name,
        visibility: league.visibility,
        paletteKey: league.paletteKey,
      });
    }
    return leagues;
  },
});

export const setLeagueVisibility = mutation({
  args: {
    leagueId: v.id('leagues'),
    visibility: leagueVisibilityValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    await ctx.db.patch(args.leagueId, { visibility: args.visibility });
    return null;
  },
});

/** League Admin: rename the League and set its Motto (slug stays stable for links). */
export const updateLeagueProfile = mutation({
  args: {
    leagueId: v.id('leagues'),
    name: v.string(),
    motto: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    const userId = await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    const parsed = parseOrThrow(updateLeagueProfileSchema, {
      name: args.name,
      motto: args.motto,
    });

    await ctx.db.patch(args.leagueId, {
      name: parsed.name,
      motto: parsed.motto === '' ? undefined : parsed.motto,
    });

    // Keep the tenants Organization name in sync when the actor is an admin
    // member — the tenants component rejects non-member Platform Admins.
    if (league.name !== parsed.name) {
      const member = await tenantsClient.getMember(ctx, league.organizationId, userId);
      if (member?.role === 'admin') {
        await tenantsClient.updateOrganization(ctx, userId, league.organizationId, {
          name: parsed.name,
        });
      }
    }
    return null;
  },
});

export const listLeagueOwners = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      owners: v.array(
        v.object({
          ownerId: v.id('owners'),
          ownerSlug: v.string(),
          displayName: v.string(),
          teamName: v.string(),
          logoPath: v.union(v.string(), v.null()),
          seasonsPlayed: v.number(),
        })
      ),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const owners = await ctx.db
      .query('owners')
      .withIndex('by_league', (q) => q.eq('leagueId', league._id))
      .collect();

    const seasonYearById = new Map(
      (
        await ctx.db
          .query('seasons')
          .withIndex('by_league', (q) => q.eq('leagueId', league._id))
          .collect()
      ).map((season) => [season._id, season.year] as const)
    );

    const result = [];
    for (const owner of owners.toSorted((a, b) => a.displayName.localeCompare(b.displayName))) {
      const teams = (
        await ctx.db
          .query('teams')
          .withIndex('by_owner', (q) => q.eq('ownerId', owner._id))
          .collect()
      ).filter((team) => team.leagueId === league._id);

      const seasonsPlayed = teams.length;
      const latestTeam = teams.toSorted(
        (a, b) => (seasonYearById.get(b.seasonId) ?? 0) - (seasonYearById.get(a.seasonId) ?? 0)
      )[0];

      result.push({
        ownerId: owner._id,
        ownerSlug: ownerPublicSlug(owner),
        displayName: owner.displayName,
        teamName: latestTeam?.name ?? owner.displayName,
        logoPath: latestTeam?.logoPath ?? null,
        seasonsPlayed,
      });
    }

    return { access: 'full' as const, owners: result };
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      league: v.object({
        _id: v.id('leagues'),
        slug: v.string(),
        name: v.string(),
        motto: v.union(v.string(), v.null()),
        visibility: leagueVisibilityValidator,
        paletteKey: v.string(),
        organizationId: v.string(),
        sleeperSync: sleeperSyncMetaValidator,
      }),
    }),
    v.object({
      access: v.literal('gated'),
      league: v.object({
        slug: v.string(),
        name: v.string(),
      }),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return {
        access: 'gated' as const,
        league: { slug: league.slug, name: league.name },
      };
    }

    return {
      access: 'full' as const,
      league: {
        _id: league._id,
        slug: league.slug,
        name: league.name,
        motto: league.motto ?? null,
        visibility: league.visibility,
        paletteKey: league.paletteKey,
        organizationId: league.organizationId,
        sleeperSync: {
          sleeperExternalLeagueId: league.sleeperExternalLeagueId ?? null,
          sleeperSyncLastSuccessAt: league.sleeperSyncLastSuccessAt ?? null,
        },
      },
    };
  },
});

const championValidator = v.object({
  year: v.number(),
  provider: providerValidator,
  ownerId: v.id('owners'),
  ownerSlug: v.string(),
  ownerDisplayName: v.string(),
  teamName: v.string(),
  logoPath: v.union(v.string(), v.null()),
});

const ownerWallEntryValidator = v.object({
  ownerId: v.id('owners'),
  ownerSlug: v.string(),
  displayName: v.string(),
  teamName: v.string(),
  logoPath: v.union(v.string(), v.null()),
  finalRank: v.union(v.number(), v.null()),
});

export const getLeagueHome = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      league: v.object({
        _id: v.id('leagues'),
        slug: v.string(),
        name: v.string(),
        motto: v.union(v.string(), v.null()),
        paletteKey: v.string(),
      }),
      champions: v.array(championValidator),
      currentSeasonYear: v.union(v.number(), v.null()),
      ownerWall: v.array(ownerWallEntryValidator),
    }),
    v.object({
      access: v.literal('gated'),
      league: v.object({ slug: v.string(), name: v.string() }),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return {
        access: 'gated' as const,
        league: { slug: league.slug, name: league.name },
      };
    }

    const seasons = (
      await ctx.db
        .query('seasons')
        .withIndex('by_league', (q) => q.eq('leagueId', league._id))
        .collect()
    ).toSorted((a, b) => b.year - a.year);

    const champions: Array<{
      year: number;
      provider: 'nfl_fantasy' | 'sleeper' | 'espn';
      ownerId: Id<'owners'>;
      ownerSlug: string;
      ownerDisplayName: string;
      teamName: string;
      logoPath: string | null;
    }> = [];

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
      const champ = teams.find((team) => team.finalRank === 1);
      if (!champ) {
        continue;
      }
      const owner = await ctx.db.get(champ.ownerId);
      if (!owner) {
        continue;
      }
      champions.push({
        year: season.year,
        provider: season.provider,
        ownerId: owner._id,
        ownerSlug: ownerPublicSlug(owner),
        ownerDisplayName: owner.displayName,
        teamName: champ.name,
        logoPath: champ.logoPath ?? null,
      });
    }

    const currentSeason = seasons[0] ?? null;
    const ownerWall: Array<{
      ownerId: Id<'owners'>;
      ownerSlug: string;
      displayName: string;
      teamName: string;
      logoPath: string | null;
      finalRank: number | null;
    }> = [];

    if (currentSeason) {
      const teams = (
        await ctx.db
          .query('teams')
          .withIndex('by_season', (q) => q.eq('seasonId', currentSeason._id))
          .collect()
      ).toSorted(
        (a, b) =>
          (a.finalRank ?? a.regularSeasonRank ?? 999) - (b.finalRank ?? b.regularSeasonRank ?? 999)
      );
      const currentComplete = isSeasonComplete({
        status: inferSeasonStatus({
          provider: currentSeason.provider,
          status: currentSeason.status,
          teams,
        }),
      });
      for (const team of teams) {
        const owner = await ctx.db.get(team.ownerId);
        if (!owner) {
          continue;
        }
        ownerWall.push({
          ownerId: owner._id,
          ownerSlug: ownerPublicSlug(owner),
          displayName: owner.displayName,
          teamName: team.name,
          logoPath: team.logoPath ?? null,
          finalRank: currentComplete ? (team.finalRank ?? null) : null,
        });
      }
    }

    return {
      access: 'full' as const,
      league: {
        _id: league._id,
        slug: league.slug,
        name: league.name,
        motto: league.motto ?? null,
        paletteKey: league.paletteKey,
      },
      champions,
      currentSeasonYear: currentSeason?.year ?? null,
      ownerWall,
    };
  },
});

export const listSeasonYears = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      seasons: v.array(
        v.object({
          year: v.number(),
          provider: providerValidator,
        })
      ),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const seasons = (
      await ctx.db
        .query('seasons')
        .withIndex('by_league', (q) => q.eq('leagueId', league._id))
        .collect()
    )
      .map((s) => ({ year: s.year, provider: s.provider }))
      .toSorted((a, b) => b.year - a.year);
    return { access: 'full' as const, seasons };
  },
});

export const getSeasonStandings = query({
  args: { slug: v.string(), year: v.number() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      season: v.object({
        year: v.number(),
        provider: providerValidator,
        isComplete: v.boolean(),
      }),
      standings: v.array(
        v.object({
          ownerId: v.id('owners'),
          ownerSlug: v.string(),
          ownerDisplayName: v.string(),
          teamName: v.string(),
          logoPath: v.union(v.string(), v.null()),
          regularSeasonRank: v.union(v.number(), v.null()),
          wins: v.union(v.number(), v.null()),
          losses: v.union(v.number(), v.null()),
          ties: v.union(v.number(), v.null()),
          pointsFor: v.union(v.number(), v.null()),
          pointsAgainst: v.union(v.number(), v.null()),
          luck: v.number(),
          expectedWins: v.number(),
          finalRank: v.union(v.number(), v.null()),
        })
      ),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const season = await ctx.db
      .query('seasons')
      .withIndex('by_league_and_year', (q) => q.eq('leagueId', league._id).eq('year', args.year))
      .unique();
    if (!season) {
      return null;
    }

    const teams = (
      await ctx.db
        .query('teams')
        .withIndex('by_season', (q) => q.eq('seasonId', season._id))
        .collect()
    ).toSorted(
      (a, b) =>
        (a.finalRank ?? a.regularSeasonRank ?? 999) - (b.finalRank ?? b.regularSeasonRank ?? 999)
    );

    const seasonComplete = isSeasonComplete({
      status: inferSeasonStatus({
        provider: season.provider,
        status: season.status,
        teams,
      }),
    });

    const seasonMatchups = await ctx.db
      .query('matchups')
      .withIndex('by_season', (q) => q.eq('seasonId', season._id))
      .collect();
    const analyticsMatchups: AnalyticsMatchup[] = seasonMatchups.map((matchup) => ({
      id: matchup._id,
      seasonId: matchup.seasonId,
      week: matchup.week,
      phase: matchup.phase,
      teamAId: matchup.teamAId,
      teamBId: matchup.teamBId,
      teamAScore: matchup.teamAScore,
      teamBScore: matchup.teamBScore,
      winnerTeamId: matchup.winnerTeamId ?? null,
    }));

    const standings = [];
    for (const team of teams) {
      const owner = await ctx.db.get(team.ownerId);
      if (!owner) {
        continue;
      }
      const { luck, expectedWins } = campaignLuck(team._id, analyticsMatchups);
      standings.push({
        ownerId: owner._id,
        ownerSlug: ownerPublicSlug(owner),
        ownerDisplayName: owner.displayName,
        teamName: team.name,
        logoPath: team.logoPath ?? null,
        regularSeasonRank: team.regularSeasonRank ?? null,
        wins: team.regularSeasonWins ?? null,
        losses: team.regularSeasonLosses ?? null,
        ties: team.regularSeasonTies ?? null,
        pointsFor: team.pointsFor ?? null,
        pointsAgainst: team.pointsAgainst ?? null,
        luck,
        expectedWins,
        finalRank: seasonComplete ? (team.finalRank ?? null) : null,
      });
    }

    return {
      access: 'full' as const,
      season: {
        year: season.year,
        provider: season.provider,
        isComplete: seasonComplete,
      },
      standings,
    };
  },
});

const matchupSummaryValidator = v.object({
  matchupId: v.id('matchups'),
  week: v.number(),
  phase: matchupPhaseValidator,
  teamAName: v.string(),
  teamBName: v.string(),
  teamAScore: v.number(),
  teamBScore: v.number(),
  teamAOwnerId: v.id('owners'),
  teamBOwnerId: v.id('owners'),
  teamAOwnerSlug: v.string(),
  teamBOwnerSlug: v.string(),
  teamAOwnerName: v.string(),
  teamBOwnerName: v.string(),
});

export const listSeasonMatchups = query({
  args: { slug: v.string(), year: v.number() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      seasonId: v.id('seasons'),
      year: v.number(),
      weeks: v.array(
        v.object({
          week: v.number(),
          matchups: v.array(matchupSummaryValidator),
        })
      ),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const season = await ctx.db
      .query('seasons')
      .withIndex('by_league_and_year', (q) => q.eq('leagueId', league._id).eq('year', args.year))
      .unique();
    if (!season) {
      return null;
    }

    const matchups = await ctx.db
      .query('matchups')
      .withIndex('by_season', (q) => q.eq('seasonId', season._id))
      .collect();

    const byWeek = new Map<number, typeof matchups>();
    for (const matchup of matchups) {
      const list = byWeek.get(matchup.week) ?? [];
      list.push(matchup);
      byWeek.set(matchup.week, list);
    }

    const weeks = [];
    for (const week of [...byWeek.keys()].toSorted((a, b) => a - b)) {
      const weekMatchups = byWeek.get(week) ?? [];
      const summaries = [];
      for (const matchup of weekMatchups) {
        const teamA = await ctx.db.get(matchup.teamAId);
        const teamB = await ctx.db.get(matchup.teamBId);
        if (!teamA || !teamB) {
          continue;
        }
        const ownerA = await ctx.db.get(teamA.ownerId);
        const ownerB = await ctx.db.get(teamB.ownerId);
        if (!ownerA || !ownerB) {
          continue;
        }
        summaries.push({
          matchupId: matchup._id,
          week: matchup.week,
          phase: matchup.phase,
          teamAName: teamA.name,
          teamBName: teamB.name,
          teamAScore: matchup.teamAScore,
          teamBScore: matchup.teamBScore,
          teamAOwnerId: ownerA._id,
          teamBOwnerId: ownerB._id,
          teamAOwnerSlug: ownerPublicSlug(ownerA),
          teamBOwnerSlug: ownerPublicSlug(ownerB),
          teamAOwnerName: ownerA.displayName,
          teamBOwnerName: ownerB.displayName,
        });
      }
      weeks.push({ week, matchups: summaries });
    }

    return {
      access: 'full' as const,
      seasonId: season._id,
      year: season.year,
      weeks,
    };
  },
});

const lineupSlotSummaryValidator = v.object({
  slot: v.string(),
  playerId: v.string(),
  playerName: v.string(),
  playerPosition: v.string(),
  points: v.number(),
  status: lineupStatusValidator,
  teamId: v.id('teams'),
});

type LineupSlotSummary = {
  slot: string;
  playerId: string;
  playerName: string;
  playerPosition: string;
  points: number;
  status: 'starter' | 'bench';
  teamId: Id<'teams'>;
};

function toLineupSlotSummary(
  slot: {
    slot: string;
    playerId: string;
    playerName: string;
    playerPosition: string;
    points: number;
    status: 'starter' | 'bench';
    teamId: Id<'teams'>;
  },
  provider?: 'nfl_fantasy' | 'sleeper' | 'espn'
): LineupSlotSummary {
  return {
    slot: provider === 'espn' ? resolveEspnStoredSlotLabel(slot.slot) : slot.slot,
    playerId: slot.playerId,
    playerName: slot.playerName,
    playerPosition: slot.playerPosition,
    points: slot.points,
    status: slot.status,
    teamId: slot.teamId,
  };
}

/** Prefer typical fantasy lineup order over alphabetical slot labels. */
const LINEUP_SLOT_RANK: Record<string, number> = {
  QB: 1,
  RB: 2,
  WR: 3,
  TE: 4,
  FLEX: 5,
  REC_FLEX: 6,
  SUPER_FLEX: 7,
  OP: 7,
  K: 8,
  DEF: 9,
  'D/ST': 9,
  DT: 10,
  DE: 10,
  DL: 10,
  LB: 11,
  CB: 12,
  S: 12,
  DB: 12,
  DP: 13,
  IDP_FLEX: 13,
  BN: 100,
  IR: 101,
  TAXI: 102,
};

function sortLineupSlots(list: LineupSlotSummary[]): LineupSlotSummary[] {
  return list.toSorted((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'starter' ? -1 : 1;
    }
    const rankA = LINEUP_SLOT_RANK[a.slot] ?? 50;
    const rankB = LINEUP_SLOT_RANK[b.slot] ?? 50;
    if (rankA !== rankB) {
      return rankA - rankB;
    }
    return a.slot.localeCompare(b.slot) || a.playerName.localeCompare(b.playerName);
  });
}

export const getMatchupDetail = query({
  args: {
    slug: v.string(),
    year: v.number(),
    matchupId: v.id('matchups'),
  },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      leagueId: v.id('leagues'),
      seasonId: v.id('seasons'),
      year: v.number(),
      matchup: matchupSummaryValidator,
      teamASlots: v.array(lineupSlotSummaryValidator),
      teamBSlots: v.array(lineupSlotSummaryValidator),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const matchup = await ctx.db.get(args.matchupId);
    if (!matchup || matchup.leagueId !== league._id) {
      return null;
    }

    const season = await ctx.db.get(matchup.seasonId);
    if (!season || season.year !== args.year) {
      return null;
    }

    const teamA = await ctx.db.get(matchup.teamAId);
    const teamB = await ctx.db.get(matchup.teamBId);
    if (!teamA || !teamB) {
      return null;
    }
    const ownerA = await ctx.db.get(teamA.ownerId);
    const ownerB = await ctx.db.get(teamB.ownerId);
    if (!ownerA || !ownerB) {
      return null;
    }

    const slots = await ctx.db
      .query('lineupSlots')
      .withIndex('by_matchup', (q) => q.eq('matchupId', matchup._id))
      .collect();

    const teamASlots = sortLineupSlots(
      slots
        .filter((slot) => slot.teamId === matchup.teamAId)
        .map((slot) => toLineupSlotSummary(slot, season.provider))
    );
    const teamBSlots = sortLineupSlots(
      slots
        .filter((slot) => slot.teamId === matchup.teamBId)
        .map((slot) => toLineupSlotSummary(slot, season.provider))
    );

    return {
      access: 'full' as const,
      leagueId: league._id,
      seasonId: season._id,
      year: season.year,
      matchup: {
        matchupId: matchup._id,
        week: matchup.week,
        phase: matchup.phase,
        teamAName: teamA.name,
        teamBName: teamB.name,
        teamAScore: matchup.teamAScore,
        teamBScore: matchup.teamBScore,
        teamAOwnerId: ownerA._id,
        teamBOwnerId: ownerB._id,
        teamAOwnerSlug: ownerPublicSlug(ownerA),
        teamBOwnerSlug: ownerPublicSlug(ownerB),
        teamAOwnerName: ownerA.displayName,
        teamBOwnerName: ownerB.displayName,
      },
      teamASlots,
      teamBSlots,
    };
  },
});

const draftPickSummaryValidator = v.object({
  pickOverall: v.number(),
  round: v.number(),
  pickInRound: v.number(),
  playerId: v.string(),
  playerName: v.string(),
  playerPosition: v.string(),
  teamName: v.string(),
  logoPath: v.union(v.string(), v.null()),
  ownerId: v.id('owners'),
  ownerSlug: v.string(),
  ownerDisplayName: v.string(),
});

export const listSeasonDraftPicks = query({
  args: { slug: v.string(), year: v.number() },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      seasonId: v.id('seasons'),
      year: v.number(),
      provider: providerValidator,
      picks: v.array(draftPickSummaryValidator),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const season = await ctx.db
      .query('seasons')
      .withIndex('by_league_and_year', (q) => q.eq('leagueId', league._id).eq('year', args.year))
      .unique();
    if (!season) {
      return null;
    }

    const draftPicks = (
      await ctx.db
        .query('draftPicks')
        .withIndex('by_season_and_overall', (q) => q.eq('seasonId', season._id))
        .collect()
    ).toSorted((a, b) => a.pickOverall - b.pickOverall);

    const picks = [];
    for (const pick of draftPicks) {
      const team = await ctx.db.get(pick.teamId);
      if (!team) {
        continue;
      }
      const owner = await ctx.db.get(team.ownerId);
      if (!owner) {
        continue;
      }
      picks.push({
        pickOverall: pick.pickOverall,
        round: pick.round,
        pickInRound: pick.pickInRound,
        playerId: pick.playerId,
        playerName: pick.playerName,
        playerPosition: pick.playerPosition,
        teamName: team.name,
        logoPath: team.logoPath ?? null,
        ownerId: owner._id,
        ownerSlug: ownerPublicSlug(owner),
        ownerDisplayName: owner.displayName,
      });
    }

    return {
      access: 'full' as const,
      seasonId: season._id,
      year: season.year,
      provider: season.provider,
      picks,
    };
  },
});

const teamMatchupRowValidator = v.object({
  matchupId: v.id('matchups'),
  week: v.number(),
  phase: matchupPhaseValidator,
  opponentOwnerId: v.id('owners'),
  opponentOwnerName: v.string(),
  opponentTeamName: v.string(),
  teamScore: v.number(),
  opponentScore: v.number(),
  result: v.union(v.literal('win'), v.literal('loss'), v.literal('tie'), v.literal('incomplete')),
});

const teamDraftPickValidator = v.object({
  pickOverall: v.number(),
  round: v.number(),
  pickInRound: v.number(),
  playerId: v.string(),
  playerName: v.string(),
  playerPosition: v.string(),
});

/** Season dossier for one Team (Owner × Season). */
export const getTeamSeasonDossier = query({
  args: {
    slug: v.string(),
    year: v.number(),
    ownerSlug: v.string(),
  },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      season: v.object({
        year: v.number(),
        provider: providerValidator,
        isComplete: v.boolean(),
      }),
      owner: v.object({
        ownerId: v.id('owners'),
        ownerSlug: v.string(),
        displayName: v.string(),
      }),
      team: v.object({
        teamId: v.id('teams'),
        name: v.string(),
        logoPath: v.union(v.string(), v.null()),
        wins: v.number(),
        losses: v.number(),
        ties: v.number(),
        winPct: v.union(v.number(), v.null()),
        regularSeasonRank: v.union(v.number(), v.null()),
        finalRank: v.union(v.number(), v.null()),
        pointsFor: v.union(v.number(), v.null()),
        pointsAgainst: v.union(v.number(), v.null()),
        luck: v.number(),
        expectedWins: v.number(),
        placementPoints: v.union(v.number(), v.null()),
      }),
      ownerYears: v.array(v.number()),
      matchups: v.array(teamMatchupRowValidator),
      draftPicks: v.array(teamDraftPickValidator),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const owner = await findOwnerBySlug(ctx, league._id, args.ownerSlug);
    if (!owner) {
      return null;
    }

    const season = await ctx.db
      .query('seasons')
      .withIndex('by_league_and_year', (q) => q.eq('leagueId', league._id).eq('year', args.year))
      .unique();
    if (!season) {
      return null;
    }

    const seasonTeams = await ctx.db
      .query('teams')
      .withIndex('by_season', (q) => q.eq('seasonId', season._id))
      .collect();
    const team = seasonTeams.find((row) => row.ownerId === owner._id);
    if (!team) {
      return null;
    }

    const seasonComplete = isSeasonComplete({
      status: inferSeasonStatus({
        provider: season.provider,
        status: season.status,
        teams: seasonTeams,
      }),
    });

    const ownerTeams = await ctx.db
      .query('teams')
      .withIndex('by_owner', (q) => q.eq('ownerId', owner._id))
      .collect();
    const ownerYearSet = new Set<number>();
    for (const ownerTeam of ownerTeams) {
      const ownerSeason = await ctx.db.get(ownerTeam.seasonId);
      if (ownerSeason && ownerSeason.leagueId === league._id) {
        ownerYearSet.add(ownerSeason.year);
      }
    }
    const ownerYears = [...ownerYearSet].toSorted((a, b) => a - b);

    const seasonMatchups = await ctx.db
      .query('matchups')
      .withIndex('by_season', (q) => q.eq('seasonId', season._id))
      .collect();

    const analyticsMatchups: AnalyticsMatchup[] = seasonMatchups.map((matchup) => ({
      id: matchup._id,
      seasonId: matchup.seasonId,
      week: matchup.week,
      phase: matchup.phase,
      teamAId: matchup.teamAId,
      teamBId: matchup.teamBId,
      teamAScore: matchup.teamAScore,
      teamBScore: matchup.teamBScore,
      winnerTeamId: matchup.winnerTeamId ?? null,
    }));
    const { luck, expectedWins } = campaignLuck(team._id, analyticsMatchups);
    const record = teamRecordFromMatchups(team._id, analyticsMatchups);
    const wins = record.wins;
    const losses = record.losses;
    const ties = record.ties;
    const computedWinPct = record.gamesPlayed > 0 ? winPct(wins, losses, ties) : null;
    const finalRank = seasonComplete ? (team.finalRank ?? null) : null;
    const placementPoints =
      seasonComplete && finalRank !== null
        ? placementPointsForRank(finalRank, seasonTeams.length) +
          (playoffTeamIds(
            seasonTeams.map((row) => ({ id: row._id, finalRank: row.finalRank ?? null })),
            analyticsMatchups
          ).has(team._id)
            ? PLAYOFF_APPEARANCE_POINTS
            : 0)
        : null;

    const teamMatchups = seasonMatchups
      .filter((matchup) => matchup.teamAId === team._id || matchup.teamBId === team._id)
      .toSorted((a, b) => a.week - b.week || a._creationTime - b._creationTime);

    const matchupRows = [];
    for (const matchup of teamMatchups) {
      const isTeamA = matchup.teamAId === team._id;
      const opponentTeam = await ctx.db.get(isTeamA ? matchup.teamBId : matchup.teamAId);
      if (!opponentTeam) {
        continue;
      }
      const opponentOwner = await ctx.db.get(opponentTeam.ownerId);
      if (!opponentOwner) {
        continue;
      }
      const teamScore = isTeamA ? matchup.teamAScore : matchup.teamBScore;
      const opponentScore = isTeamA ? matchup.teamBScore : matchup.teamAScore;
      const result = teamMatchupResult(team._id, {
        teamAId: matchup.teamAId,
        teamBId: matchup.teamBId,
        teamAScore: matchup.teamAScore,
        teamBScore: matchup.teamBScore,
        winnerTeamId: matchup.winnerTeamId ?? null,
      });
      matchupRows.push({
        matchupId: matchup._id,
        week: matchup.week,
        phase: matchup.phase,
        opponentOwnerId: opponentOwner._id,
        opponentOwnerName: opponentOwner.displayName,
        opponentTeamName: opponentTeam.name,
        teamScore,
        opponentScore,
        result,
      });
    }

    const draftPicks = (
      await ctx.db
        .query('draftPicks')
        .withIndex('by_season_and_overall', (q) => q.eq('seasonId', season._id))
        .collect()
    )
      .filter((pick) => pick.teamId === team._id)
      .toSorted((a, b) => a.pickOverall - b.pickOverall)
      .map((pick) => ({
        pickOverall: pick.pickOverall,
        round: pick.round,
        pickInRound: pick.pickInRound,
        playerId: pick.playerId,
        playerName: pick.playerName,
        playerPosition: pick.playerPosition,
      }));

    return {
      access: 'full' as const,
      season: {
        year: season.year,
        provider: season.provider,
        isComplete: seasonComplete,
      },
      owner: {
        ownerId: owner._id,
        ownerSlug: ownerPublicSlug(owner),
        displayName: owner.displayName,
      },
      team: {
        teamId: team._id,
        name: team.name,
        logoPath: team.logoPath ?? null,
        wins,
        losses,
        ties,
        winPct: computedWinPct,
        regularSeasonRank: team.regularSeasonRank ?? null,
        finalRank,
        pointsFor: team.pointsFor ?? null,
        pointsAgainst: team.pointsAgainst ?? null,
        luck,
        expectedWins,
        placementPoints,
      },
      ownerYears,
      matchups: matchupRows,
      draftPicks,
    };
  },
});
