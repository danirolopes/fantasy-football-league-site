'use node';

/**
 * ESPN history import orchestrator (no weekly sync).
 * Cookies are passed as action args from the CLI — never stored on the League.
 *
 * Runs on the Node action runtime (512 MiB) so season + week streaming fits.
 * CLI only resolves the League and invokes backfillLeague once.
 */

import { v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { internalAction, type ActionCtx } from './_generated/server';
import {
  discoverEspnSeasonYearsFromAnchor,
  fetchEspnPlayerInfo,
  fetchEspnSeasonBundle,
  fetchEspnSeasonCompleteness,
  fetchEspnWeekMatchups,
} from './lib/espnApi';
import {
  buildEspnSeasonImport,
  harvestEspnPlayersFromSchedule,
  isEspnSeasonComplete,
  matchupsFromEspnWeekSchedule,
  weeksFromEspnSchedule,
  type EspnCookies,
  type EspnImportSeasonDto,
  type EspnPlayerInfo,
} from './lib/espnImport';
import type { ImportMatchupDto } from './lib/sleeperImport';

const DRAFT_BATCH = 50;
/** ESPN HTTP concurrency for week lineups + logo downloads. */
const ESPN_FETCH_CONCURRENCY = 4;
/** Matchup DTOs per insert mutation (~24 × ~45 slots ≈ 1.1k writes). */
const MATCHUP_WRITE_BATCH = 24;

const authArgs = {
  swid: v.string(),
  espnS2: v.string(),
};

/** Run async work over items with a fixed concurrency pool; results preserve input order. */
async function mapPool<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) {
    return [];
  }
  const results: R[] = Array.from({ length: items.length });
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    for (;;) {
      const index = next;
      next += 1;
      if (index >= items.length) {
        return;
      }
      results[index] = await fn(items[index]!, index);
    }
  });
  await Promise.all(workers);
  return results;
}

function looksLikeImageBytes(bytes: Uint8Array): boolean {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return true;
  }
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return true;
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
    return true;
  }
  return false;
}

async function downloadLogoToStorage(ctx: ActionCtx, url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': 'league-archive-espn-import/1.0' },
    });
    if (!response.ok) {
      console.error('ESPN logo download failed', { url, status: response.status });
      return null;
    }
    const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
    const buffer = new Uint8Array(await response.arrayBuffer());
    if (!contentType.startsWith('image/') && !looksLikeImageBytes(buffer)) {
      console.error('ESPN logo unexpected content-type', { url, contentType });
      return null;
    }
    const blobType = contentType.startsWith('image/') ? contentType : 'application/octet-stream';
    const blob = new Blob([buffer], { type: blobType });
    const storageId = await ctx.storage.store(blob);
    return await ctx.storage.getUrl(storageId);
  } catch (error) {
    console.error('ESPN logo download error', {
      url,
      error: error instanceof Error ? error.message : 'unknown',
    });
    return null;
  }
}

async function materializeTeamLogoPaths(
  ctx: ActionCtx,
  teams: EspnImportSeasonDto['teams']
): Promise<EspnImportSeasonDto['teams']> {
  const urls = [
    ...new Set(
      teams
        .map((team) => team.logoUrl || team.logoPath)
        .filter(
          (source): source is string =>
            typeof source === 'string' &&
            (source.startsWith('http://') || source.startsWith('https://'))
        )
    ),
  ];
  const cache = new Map<string, string | null>();
  await mapPool(urls, ESPN_FETCH_CONCURRENCY, async (url) => {
    cache.set(url, await downloadLogoToStorage(ctx, url));
    return url;
  });

  return teams.map((team) => {
    const source = team.logoUrl || team.logoPath;
    if (!source || !(source.startsWith('http://') || source.startsWith('https://'))) {
      return team;
    }
    const stored = cache.get(source) ?? null;
    return {
      ...team,
      logoPath: stored ?? source,
    };
  });
}

async function backfillMissingDraftPlayers(
  year: number,
  draftPlayerIds: number[],
  players: Map<string, EspnPlayerInfo>,
  auth: EspnCookies
): Promise<void> {
  const missing = draftPlayerIds.filter((id) => {
    const info = players.get(String(id));
    return !info || info.fullName.startsWith('Player ');
  });
  if (missing.length === 0) {
    return;
  }
  const fetched = await fetchEspnPlayerInfo(year, missing, auth);
  for (const [id, info] of fetched) {
    players.set(id, info);
  }
}

/** Classify complete years + overlap gate (no writes). */
export const planBackfill = internalAction({
  args: {
    leagueId: v.id('leagues'),
    espnLeagueId: v.string(),
    ...authArgs,
  },
  returns: v.object({
    ok: v.boolean(),
    completeYears: v.optional(v.array(v.number())),
    skippedIncompleteYears: v.optional(v.array(v.number())),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const auth: EspnCookies = { swid: args.swid, espnS2: args.espnS2 };
    try {
      const reachableYears = await discoverEspnSeasonYearsFromAnchor(args.espnLeagueId, auth);
      const completeYears: number[] = [];
      const skippedIncompleteYears: number[] = [];
      for (const year of reachableYears) {
        const probe = await fetchEspnSeasonCompleteness(args.espnLeagueId, year, auth);
        if (!probe) {
          continue;
        }
        if (isEspnSeasonComplete(probe)) {
          completeYears.push(year);
        } else {
          skippedIncompleteYears.push(year);
        }
      }

      if (completeYears.length === 0) {
        return {
          ok: false,
          error: `No complete ESPN seasons found for league ${args.espnLeagueId}`,
          skippedIncompleteYears,
        };
      }

      const existing: Array<{ year: number; provider: string }> = await ctx.runQuery(
        internal.espnImport.listSeasonYearsForLeague,
        { leagueId: args.leagueId }
      );
      const foreignOverlaps = completeYears
        .filter((year) => {
          const row = existing.find((s) => s.year === year);
          return row !== undefined && row.provider !== 'espn';
        })
        .toSorted((a, b) => a - b);
      if (foreignOverlaps.length > 0) {
        return {
          ok: false,
          error: `Fail-on-overlap: Season(s) already exist for other Provider(s) in year(s) ${foreignOverlaps.join(', ')}`,
          skippedIncompleteYears,
        };
      }

      return {
        ok: true,
        completeYears: completeYears.toSorted((a, b) => a - b),
        skippedIncompleteYears,
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'ESPN plan failed',
      };
    }
  },
});

/** Import a single complete ESPN year (lineups streamed week-by-week). */
export const importYear = internalAction({
  args: {
    leagueId: v.id('leagues'),
    espnLeagueId: v.string(),
    year: v.number(),
    ...authArgs,
  },
  returns: v.object({
    ok: v.boolean(),
    year: v.optional(v.number()),
    matchupCount: v.optional(v.number()),
    lineupSlotCount: v.optional(v.number()),
    draftPickCount: v.optional(v.number()),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const auth: EspnCookies = { swid: args.swid, espnS2: args.espnS2 };
    try {
      const bundle = await fetchEspnSeasonBundle(args.espnLeagueId, args.year, auth);
      if (!bundle || !isEspnSeasonComplete(bundle)) {
        return {
          ok: false,
          error: `ESPN season ${args.year} is missing or incomplete`,
        };
      }

      const weeks = weeksFromEspnSchedule(bundle.schedule);
      // Drop full-season schedule from the working bundle before week streaming.
      const seasonShell = { ...bundle, schedule: [] as typeof bundle.schedule };
      const players = new Map<string, EspnPlayerInfo>();

      for (;;) {
        const cleared: { done: boolean } = await ctx.runMutation(
          internal.espnImport.clearEspnSeasonChildrenChunk,
          { leagueId: args.leagueId, year: args.year }
        );
        if (cleared.done) {
          break;
        }
      }

      const seasonDto = buildEspnSeasonImport({
        espnLeagueId: args.espnLeagueId,
        league: seasonShell,
        players,
        skipCompletenessCheck: true,
      });

      const teams = await materializeTeamLogoPaths(ctx, seasonDto.teams);
      const teamsResult: { seasonId: Id<'seasons'> } = await ctx.runMutation(
        internal.espnImport.upsertEspnSeasonTeams,
        {
          leagueId: args.leagueId,
          year: seasonDto.year,
          externalSeasonId: seasonDto.externalSeasonId,
          status: seasonDto.status,
          teams,
        }
      );
      const seasonId = teamsResult.seasonId;

      let matchupCount = 0;
      let lineupSlotCount = 0;
      const pendingMatchups: ImportMatchupDto[] = [];
      // Serialize harvest + writes while week HTTP runs with concurrency.
      let writeChain: Promise<void> = Promise.resolve();
      let writeFailed: Error | null = null;

      const flushMatchupBatch = async (force = false): Promise<void> => {
        while (
          pendingMatchups.length >= MATCHUP_WRITE_BATCH ||
          (force && pendingMatchups.length > 0)
        ) {
          const take = Math.min(MATCHUP_WRITE_BATCH, pendingMatchups.length);
          const batch = pendingMatchups.splice(0, take);
          const result: { matchupCount: number; lineupSlotCount: number } = await ctx.runMutation(
            internal.espnImport.insertEspnMatchupBatch,
            { leagueId: args.leagueId, seasonId, matchups: batch }
          );
          matchupCount += result.matchupCount;
          lineupSlotCount += result.lineupSlotCount;
        }
      };

      const enqueueWeekWrite = (
        week: number,
        weekSchedule: Awaited<ReturnType<typeof fetchEspnWeekMatchups>>
      ) => {
        writeChain = writeChain.then(async () => {
          if (writeFailed) {
            return;
          }
          try {
            harvestEspnPlayersFromSchedule(weekSchedule, players);
            const weekMatchups = matchupsFromEspnWeekSchedule(weekSchedule, week, players);
            if (weekMatchups.length === 0) {
              return;
            }
            pendingMatchups.push(...weekMatchups);
            await flushMatchupBatch(false);
          } catch (error) {
            writeFailed = error instanceof Error ? error : new Error(String(error));
          }
        });
      };

      await mapPool(weeks, ESPN_FETCH_CONCURRENCY, async (week) => {
        const weekSchedule = await fetchEspnWeekMatchups(args.espnLeagueId, args.year, week, auth);
        // Enqueue write without awaiting so the fetch pool stays busy.
        enqueueWeekWrite(week, weekSchedule);
      });
      await writeChain;
      if (writeFailed) {
        throw writeFailed;
      }
      await flushMatchupBatch(true);

      const draftIds = (bundle.draftDetail?.picks ?? [])
        .map((pick) => pick.playerId)
        .filter((id): id is number => typeof id === 'number' && id > 0);
      await backfillMissingDraftPlayers(args.year, draftIds, players, auth);

      const draftDto = buildEspnSeasonImport({
        espnLeagueId: args.espnLeagueId,
        league: seasonShell,
        players,
        skipCompletenessCheck: true,
      });

      for (let i = 0; i < draftDto.draftPicks.length; i += DRAFT_BATCH) {
        const batch = draftDto.draftPicks.slice(i, i + DRAFT_BATCH);
        await ctx.runMutation(internal.espnImport.insertEspnDraftBatch, {
          leagueId: args.leagueId,
          seasonId,
          draftPicks: batch,
        });
      }

      return {
        ok: true,
        year: args.year,
        matchupCount,
        lineupSlotCount,
        draftPickCount: draftDto.draftPicks.length,
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : `ESPN import year ${args.year} failed`,
      };
    }
  },
});

export const finalizeBackfill = internalAction({
  args: {
    leagueId: v.id('leagues'),
    espnLeagueId: v.string(),
  },
  returns: v.object({ ok: v.literal(true), espnLeagueId: v.string() }),
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.espnImport.setEspnLeaguePointer, {
      leagueId: args.leagueId,
      espnExternalLeagueId: args.espnLeagueId,
    });
    return { ok: true as const, espnLeagueId: args.espnLeagueId };
  },
});

/**
 * Full history backfill: plan → import each year in an isolated child action → finalize.
 * Prefer this over the CLI batching mutations one-by-one.
 */
export const backfillLeague = internalAction({
  args: {
    leagueId: v.id('leagues'),
    espnLeagueId: v.string(),
    ...authArgs,
  },
  returns: v.object({
    ok: v.boolean(),
    espnLeagueId: v.optional(v.string()),
    importedYears: v.optional(v.array(v.number())),
    skippedIncompleteYears: v.optional(v.array(v.number())),
    yearResults: v.optional(
      v.array(
        v.object({
          year: v.number(),
          matchupCount: v.number(),
          lineupSlotCount: v.number(),
          draftPickCount: v.number(),
        })
      )
    ),
    error: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const plan: {
      ok: boolean;
      completeYears?: number[];
      skippedIncompleteYears?: number[];
      error?: string;
    } = await ctx.runAction(internal.espnImportActions.planBackfill, args);
    if (!plan.ok || !plan.completeYears) {
      return {
        ok: false,
        error: plan.error ?? 'ESPN plan failed',
        skippedIncompleteYears: plan.skippedIncompleteYears,
      };
    }

    const yearResults: Array<{
      year: number;
      matchupCount: number;
      lineupSlotCount: number;
      draftPickCount: number;
    }> = [];
    for (const year of plan.completeYears) {
      // Child action = fresh Node isolate per year (memory + timeout isolation).
      const yearResult: {
        ok: boolean;
        year?: number;
        matchupCount?: number;
        lineupSlotCount?: number;
        draftPickCount?: number;
        error?: string;
      } = await ctx.runAction(internal.espnImportActions.importYear, {
        leagueId: args.leagueId,
        espnLeagueId: args.espnLeagueId,
        year,
        swid: args.swid,
        espnS2: args.espnS2,
      });
      if (!yearResult.ok || yearResult.year === undefined) {
        return {
          ok: false,
          error: yearResult.error ?? `Failed importing ${year}`,
          importedYears: yearResults.map((r) => r.year),
          skippedIncompleteYears: plan.skippedIncompleteYears,
          yearResults,
        };
      }
      yearResults.push({
        year: yearResult.year,
        matchupCount: yearResult.matchupCount ?? 0,
        lineupSlotCount: yearResult.lineupSlotCount ?? 0,
        draftPickCount: yearResult.draftPickCount ?? 0,
      });
    }

    await ctx.runAction(internal.espnImportActions.finalizeBackfill, {
      leagueId: args.leagueId,
      espnLeagueId: args.espnLeagueId,
    });

    return {
      ok: true,
      espnLeagueId: args.espnLeagueId,
      importedYears: yearResults.map((r) => r.year),
      skippedIncompleteYears: plan.skippedIncompleteYears,
      yearResults,
    };
  },
});
