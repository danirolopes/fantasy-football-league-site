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

function looksLikeImageBytes(bytes: Uint8Array): boolean {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true; // jpeg
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return true; // png
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return true; // gif
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true; // webp
  }
  return false;
}

async function downloadLogoToStorage(ctx: ActionCtx, url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': 'league-archive-sleeper-sync/1.0' },
    });
    if (!response.ok) {
      console.error('Sleeper logo download failed', { url, status: response.status });
      return null;
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
    const buffer = new Uint8Array(await response.arrayBuffer());
    // Sleeper /uploads often returns application/octet-stream.
    if (!contentType.startsWith('image/') && !looksLikeImageBytes(buffer)) {
      console.error('Sleeper logo unexpected content-type', { url, contentType });
      return null;
    }
    const blobType = contentType.startsWith('image/') ? contentType : 'application/octet-stream';
    const blob = new Blob([buffer], { type: blobType });
    const storageId = await ctx.storage.store(blob);
    return await ctx.storage.getUrl(storageId);
  } catch (error) {
    console.error('Sleeper logo download error', {
      url,
      error: error instanceof Error ? error.message : 'unknown',
    });
    return null;
  }
}

/** Download CDN avatars into Convex storage so Team.logoPath is first-party. */
async function materializeTeamLogoPaths(
  ctx: ActionCtx,
  teams: ReturnType<typeof buildSleeperSeasonImport>['teams']
): Promise<ReturnType<typeof buildSleeperSeasonImport>['teams']> {
  const cache = new Map<string, string | null>();
  const result = [];
  for (const team of teams) {
    const source = team.logoUrl || team.logoPath;
    if (!source || !(source.startsWith('http://') || source.startsWith('https://'))) {
      result.push(team);
      continue;
    }
    if (!cache.has(source)) {
      cache.set(source, await downloadLogoToStorage(ctx, source));
    }
    const stored = cache.get(source) ?? null;
    result.push({
      ...team,
      // Keep CDN as last-resort fallback when storage download fails.
      logoPath: stored ?? source,
    });
  }
  return result;
}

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

  // Download avatars into Convex file storage; Team.logoPath becomes a storage URL.
  const teams = await materializeTeamLogoPaths(ctx, seasonDto.teams);

  const teamsResult: { seasonId: Id<'seasons'>; teamCount: number } = await ctx.runMutation(
    internal.sleeperImport.upsertSleeperSeasonTeams,
    {
      leagueId,
      year: seasonDto.year,
      externalSeasonId: seasonDto.externalSeasonId,
      status: seasonDto.status,
      teams,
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

  await ctx.runMutation(internal.teamFinalRanks.normalizeIncompleteSeasonPlacements, {
    leagueId: args.leagueId,
  });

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

/** Set Sleeper pointer + backfill the previous_league_id chain for any League. */
export const backfillLeague = internalAction({
  args: {
    leagueId: v.id('leagues'),
    sleeperLeagueId: v.string(),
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
      sleeperExternalLeagueId: args.sleeperLeagueId,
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
