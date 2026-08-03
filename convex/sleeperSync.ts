import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import {
  internalAction,
  internalQuery,
  mutation,
  type ActionCtx,
  type MutationCtx,
} from './_generated/server';
import { isPlatformAdmin, requireAuthUserId } from './lib/auth';
import {
  discoverSuccessorLeagueId,
  fetchLeague,
  fetchNflPlayers,
  fetchNflState,
  fetchSeasonBundle,
  fetchUsers,
  walkPreviousLeagueIds,
  WYML_SLEEPER_LEAGUE_ID,
} from './lib/sleeperApi';
import { buildSleeperSeasonImport } from './lib/sleeperImport';
import { isTuesdaySixAmEastern } from './lib/sleeperSchedule';
import { tenantsClient } from './lib/tenantsClient';

const MATCHUP_BATCH = 2;
const DRAFT_BATCH = 50;
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 60 * 60 * 1000;

export const getLeagueSyncMeta = internalQuery({
  args: { leagueId: v.id('leagues') },
  returns: v.union(
    v.object({
      _id: v.id('leagues'),
      sleeperExternalLeagueId: v.union(v.string(), v.null()),
      sleeperSyncLastSuccessAt: v.union(v.number(), v.null()),
      sleeperSyncLastAttemptAt: v.union(v.number(), v.null()),
      sleeperSyncLastError: v.union(v.string(), v.null()),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      return null;
    }
    return {
      _id: league._id,
      sleeperExternalLeagueId: league.sleeperExternalLeagueId ?? null,
      sleeperSyncLastSuccessAt: league.sleeperSyncLastSuccessAt ?? null,
      sleeperSyncLastAttemptAt: league.sleeperSyncLastAttemptAt ?? null,
      sleeperSyncLastError: league.sleeperSyncLastError ?? null,
    };
  },
});

export const listLeaguesWithSleeper = internalQuery({
  args: {},
  returns: v.array(
    v.object({
      leagueId: v.id('leagues'),
      sleeperExternalLeagueId: v.string(),
    })
  ),
  handler: async (ctx) => {
    // Bounded: Platform Admin provisions Leagues; not unbounded user content.
    const leagues = await ctx.db.query('leagues').collect();
    return leagues.flatMap((league) =>
      league.sleeperExternalLeagueId
        ? [{ leagueId: league._id, sleeperExternalLeagueId: league.sleeperExternalLeagueId }]
        : []
    );
  },
});

type PersistSeasonResult = {
  seasonId: Id<'seasons'>;
  year: number;
  matchupCount: number;
  lineupSlotCount: number;
  draftPickCount: number;
};

async function persistSeason(
  ctx: ActionCtx,
  leagueId: Id<'leagues'>,
  seasonDto: ReturnType<typeof buildSleeperSeasonImport>
): Promise<PersistSeasonResult> {
  // Chunked clear — full-season delete exceeds Convex's 4096-read limit (lineup slots).
  for (;;) {
    const cleared: { done: boolean; deletedMatchups: number; existed: boolean } =
      await ctx.runMutation(internal.sleeperImport.clearSleeperSeasonChildrenChunk, {
        leagueId,
        year: seasonDto.year,
      });
    if (cleared.done) {
      break;
    }
  }

  const teamsResult: { seasonId: Id<'seasons'>; teamCount: number } = await ctx.runMutation(
    internal.sleeperImport.upsertSleeperSeasonTeams,
    {
      leagueId,
      year: seasonDto.year,
      externalSeasonId: seasonDto.externalSeasonId,
      teams: seasonDto.teams,
    }
  );
  const seasonId = teamsResult.seasonId;

  let matchupCount = 0;
  let lineupSlotCount = 0;
  for (let i = 0; i < seasonDto.matchups.length; i += MATCHUP_BATCH) {
    const batch = seasonDto.matchups.slice(i, i + MATCHUP_BATCH);
    const result: { matchupCount: number; lineupSlotCount: number } = await ctx.runMutation(
      internal.sleeperImport.insertSleeperMatchupBatch,
      {
        leagueId,
        seasonId,
        matchups: batch,
      }
    );
    matchupCount += result.matchupCount;
    lineupSlotCount += result.lineupSlotCount;
  }

  let draftPickCount = 0;
  for (let i = 0; i < seasonDto.draftPicks.length; i += DRAFT_BATCH) {
    const batch = seasonDto.draftPicks.slice(i, i + DRAFT_BATCH);
    const result: { draftPickCount: number } = await ctx.runMutation(
      internal.sleeperImport.insertSleeperDraftBatch,
      {
        leagueId,
        seasonId,
        draftPicks: batch,
      }
    );
    draftPickCount += result.draftPickCount;
  }

  return { seasonId, year: seasonDto.year, matchupCount, lineupSlotCount, draftPickCount };
}

async function resolveActiveLeagueId(
  storedId: string
): Promise<{ activeId: string; rolled: boolean }> {
  const league = await fetchLeague(storedId);
  const state = await fetchNflState();
  const leagueSeason = Number(league.season);
  const targetSeason = Number(state.league_season);

  if (
    Number.isFinite(leagueSeason) &&
    Number.isFinite(targetSeason) &&
    leagueSeason < targetSeason
  ) {
    const users = await fetchUsers(storedId);
    const seedUserId = users[0]?.user_id;
    if (seedUserId) {
      const successor = await discoverSuccessorLeagueId(storedId, seedUserId, String(targetSeason));
      if (successor) {
        return { activeId: successor, rolled: true };
      }
    }
  }

  return { activeId: storedId, rolled: false };
}

type SyncLeagueResult = {
  imported: PersistSeasonResult[];
  activeId: string;
};

type SyncActionResult = {
  ok: boolean;
  activeId?: string;
  importedYears: number[];
  error?: string;
};

async function syncLeagueOnce(
  ctx: ActionCtx,
  args: { leagueId: Id<'leagues'>; mode: 'backfill' | 'weekly' }
): Promise<SyncLeagueResult> {
  const meta: {
    _id: Id<'leagues'>;
    sleeperExternalLeagueId: string | null;
    sleeperSyncLastSuccessAt: number | null;
    sleeperSyncLastAttemptAt: number | null;
    sleeperSyncLastError: string | null;
  } | null = await ctx.runQuery(internal.sleeperSync.getLeagueSyncMeta, {
    leagueId: args.leagueId,
  });
  if (!meta?.sleeperExternalLeagueId) {
    throw new Error('League has no sleeperExternalLeagueId');
  }

  await ctx.runMutation(internal.sleeperImport.setSleeperSyncPointer, {
    leagueId: args.leagueId,
    sleeperSyncLastAttemptAt: Date.now(),
  });

  const { activeId, rolled } = await resolveActiveLeagueId(meta.sleeperExternalLeagueId);
  if (rolled || activeId !== meta.sleeperExternalLeagueId) {
    await ctx.runMutation(internal.sleeperImport.setSleeperSyncPointer, {
      leagueId: args.leagueId,
      sleeperExternalLeagueId: activeId,
    });
  }

  const seasons =
    args.mode === 'backfill'
      ? await walkPreviousLeagueIds(activeId)
      : [await fetchLeague(activeId)];

  // One `/players/nfl` pull per job — names/positions for lineup slots (docs: ≤1/day).
  const players = await fetchNflPlayers();

  const imported: PersistSeasonResult[] = [];
  for (const league of seasons) {
    const bundle = await fetchSeasonBundle(league);
    const dto = buildSleeperSeasonImport({ ...bundle, players });
    const result = await persistSeason(ctx, args.leagueId, dto);
    imported.push(result);
  }

  await ctx.runMutation(internal.sleeperImport.setSleeperSyncPointer, {
    leagueId: args.leagueId,
    sleeperExternalLeagueId: activeId,
    sleeperSyncLastSuccessAt: Date.now(),
    sleeperSyncLastError: null,
  });

  return { imported, activeId };
}

export const syncLeagueInternal = internalAction({
  args: {
    leagueId: v.id('leagues'),
    mode: v.union(v.literal('backfill'), v.literal('weekly')),
    attempt: v.optional(v.number()),
  },
  returns: v.object({
    ok: v.boolean(),
    activeId: v.optional(v.string()),
    importedYears: v.array(v.number()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, args): Promise<SyncActionResult> => {
    const attempt = args.attempt ?? 0;
    try {
      const result = await syncLeagueOnce(ctx, {
        leagueId: args.leagueId,
        mode: args.mode,
      });
      return {
        ok: true,
        activeId: result.activeId,
        importedYears: result.imported.map((row) => row.year),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown Sleeper sync error';
      console.error('Sleeper sync failed', {
        leagueId: args.leagueId,
        attempt,
        message,
      });
      await ctx.runMutation(internal.sleeperImport.setSleeperSyncPointer, {
        leagueId: args.leagueId,
        sleeperSyncLastAttemptAt: Date.now(),
        sleeperSyncLastError: message,
      });

      if (attempt < MAX_RETRIES) {
        await ctx.scheduler.runAfter(RETRY_DELAY_MS, internal.sleeperSync.syncLeagueInternal, {
          leagueId: args.leagueId,
          mode: args.mode,
          attempt: attempt + 1,
        });
      }

      return { ok: false, importedYears: [], error: message };
    }
  },
});

/** Tue ~6am ET window: cron fires at 10:00 and 11:00 UTC; gate on America/New_York hour. */
export const runWeeklySyncWindow = internalAction({
  args: {},
  returns: v.object({
    ran: v.boolean(),
    scheduled: v.number(),
  }),
  handler: async (ctx): Promise<{ ran: boolean; scheduled: number }> => {
    if (!isTuesdaySixAmEastern()) {
      return { ran: false, scheduled: 0 };
    }

    const leagues: Array<{ leagueId: Id<'leagues'>; sleeperExternalLeagueId: string }> =
      await ctx.runQuery(internal.sleeperSync.listLeaguesWithSleeper, {});
    for (const league of leagues) {
      await ctx.scheduler.runAfter(0, internal.sleeperSync.syncLeagueInternal, {
        leagueId: league.leagueId,
        mode: 'weekly',
        attempt: 0,
      });
    }
    return { ran: true, scheduled: leagues.length };
  },
});

export const backfillWatchYourMouth = internalAction({
  args: {
    leagueId: v.id('leagues'),
    sleeperLeagueId: v.optional(v.string()),
  },
  returns: v.object({
    ok: v.boolean(),
    activeId: v.optional(v.string()),
    importedYears: v.array(v.number()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, args): Promise<SyncActionResult> => {
    await ctx.runMutation(internal.sleeperImport.setSleeperSyncPointer, {
      leagueId: args.leagueId,
      sleeperExternalLeagueId: args.sleeperLeagueId ?? WYML_SLEEPER_LEAGUE_ID,
    });
    return await ctx.runAction(internal.sleeperSync.syncLeagueInternal, {
      leagueId: args.leagueId,
      mode: 'backfill',
      attempt: 0,
    });
  },
});

async function requireLeagueAdminOrPlatformAdmin(ctx: MutationCtx, organizationId: string) {
  const userId = await requireAuthUserId(ctx);
  if (await isPlatformAdmin(ctx, userId)) {
    return userId;
  }
  const member = await tenantsClient.getMember(ctx, organizationId, userId);
  if (!member || member.role !== 'admin') {
    throw new ConvexError('League Admin or Platform Admin required');
  }
  return userId;
}

export const triggerSync = mutation({
  args: {
    leagueId: v.id('leagues'),
    mode: v.optional(v.union(v.literal('backfill'), v.literal('weekly'))),
  },
  returns: v.object({ scheduled: v.boolean() }),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    await requireLeagueAdminOrPlatformAdmin(ctx, league.organizationId);
    if (!league.sleeperExternalLeagueId) {
      throw new ConvexError('League has no Sleeper connection');
    }

    await ctx.scheduler.runAfter(0, internal.sleeperSync.syncLeagueInternal, {
      leagueId: args.leagueId,
      mode: args.mode ?? 'weekly',
      attempt: 0,
    });
    return { scheduled: true };
  },
});
