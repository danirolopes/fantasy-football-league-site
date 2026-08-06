/**
 * ESPN history import orchestrator (no weekly sync).
 * Cookies are passed as action args from the CLI — never stored on the League.
 *
 * Memory: planBackfill only classifies years; importYear streams one season
 * (teams/draft first, then one week of lineups at a time).
 */

import { v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { internalAction, type ActionCtx } from './_generated/server';
import { fetchEspnPlayerInfo, fetchEspnSeasonBundle, fetchEspnWeekMatchups } from './lib/espnApi';
import {
  buildEspnSeasonImport,
  inferEspnMatchupPhase,
  isEspnSeasonComplete,
  slotsFromEspnRosterSide,
  winnerExternalTeamIdFromEspnRow,
  type EspnCookies,
  type EspnImportSeasonDto,
  type ImportMatchupDto,
} from './lib/espnImport';

const MATCHUP_BATCH = 2;
const DRAFT_BATCH = 50;
const PROBE_START_YEAR = 2015;

const authArgs = {
  swid: v.string(),
  espnS2: v.string(),
};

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
      logoPath: stored ?? source,
    });
  }
  return result;
}

async function listReachableYears(espnLeagueId: string, auth: EspnCookies): Promise<number[]> {
  const end = new Date().getUTCFullYear() + 1;
  const years: number[] = [];
  for (let year = PROBE_START_YEAR; year <= end; year += 1) {
    const path = `/seasons/${year}/segments/0/leagues/${espnLeagueId}?view=mSettings`;
    const response = await fetch(`https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl${path}`, {
      headers: {
        Cookie: `SWID=${auth.swid}; espn_s2=${auth.espnS2}`,
        Accept: 'application/json',
      },
    });
    if (response.ok) {
      years.push(year);
      await response.arrayBuffer();
    }
  }
  return years;
}

function weeksFromSchedule(
  schedule: NonNullable<NonNullable<Awaited<ReturnType<typeof fetchEspnSeasonBundle>>>['schedule']>
): number[] {
  const weeks = new Set<number>();
  for (const row of schedule ?? []) {
    if (row.matchupPeriodId !== null && row.matchupPeriodId !== undefined) {
      weeks.add(row.matchupPeriodId);
    }
  }
  return [...weeks].toSorted((a, b) => a - b);
}

/** Build matchup DTOs for one week from mMatchup (includes lineup slots). */
export function matchupsFromEspnWeekSchedule(
  schedule: Awaited<ReturnType<typeof fetchEspnWeekMatchups>>,
  week: number
): ImportMatchupDto[] {
  const matchups: ImportMatchupDto[] = [];
  for (const row of schedule) {
    if (
      row.matchupPeriodId !== null &&
      row.matchupPeriodId !== undefined &&
      row.matchupPeriodId !== week
    ) {
      continue;
    }
    const homeId = row.home?.teamId;
    const awayId = row.away?.teamId;
    if (homeId === null || homeId === undefined || awayId === null || awayId === undefined) {
      continue;
    }
    const teamAExternalTeamId = String(Math.min(homeId, awayId));
    const teamBExternalTeamId = String(Math.max(homeId, awayId));
    const homeIsA = String(homeId) === teamAExternalTeamId;
    const teamAScore = (homeIsA ? row.home?.totalPoints : row.away?.totalPoints) ?? 0;
    const teamBScore = (homeIsA ? row.away?.totalPoints : row.home?.totalPoints) ?? 0;
    const homeSlots = slotsFromEspnRosterSide(String(homeId), row.home);
    const awaySlots = slotsFromEspnRosterSide(String(awayId), row.away);

    matchups.push({
      week: row.matchupPeriodId ?? week,
      phase: inferEspnMatchupPhase(row.playoffTierType),
      teamAExternalTeamId,
      teamBExternalTeamId,
      teamAScore,
      teamBScore,
      winnerExternalTeamId: winnerExternalTeamIdFromEspnRow(row),
      slots: [...homeSlots, ...awaySlots],
    });
  }
  matchups.sort((a, b) => a.teamAExternalTeamId.localeCompare(b.teamAExternalTeamId));
  return matchups;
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
      const reachableYears = await listReachableYears(args.espnLeagueId, auth);
      const completeYears: number[] = [];
      const skippedIncompleteYears: number[] = [];
      for (const year of reachableYears) {
        const bundle = await fetchEspnSeasonBundle(args.espnLeagueId, year, auth);
        if (!bundle) {
          continue;
        }
        if (isEspnSeasonComplete(bundle)) {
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

      const draftIds = (bundle.draftDetail?.picks ?? [])
        .map((pick) => pick.playerId)
        .filter((id): id is number => typeof id === 'number' && id > 0);
      const players = await fetchEspnPlayerInfo(args.year, draftIds, auth);

      const weeks = weeksFromSchedule(bundle.schedule ?? []);
      // Matchups written later per week — build DTO for teams + draft only.
      const seasonDto = buildEspnSeasonImport({
        espnLeagueId: args.espnLeagueId,
        league: { ...bundle, schedule: [] },
        players,
        skipCompletenessCheck: true,
      });

      for (;;) {
        const cleared: { done: boolean } = await ctx.runMutation(
          internal.espnImport.clearEspnSeasonChildrenChunk,
          { leagueId: args.leagueId, year: args.year }
        );
        if (cleared.done) {
          break;
        }
      }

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

      for (let i = 0; i < seasonDto.draftPicks.length; i += DRAFT_BATCH) {
        const batch = seasonDto.draftPicks.slice(i, i + DRAFT_BATCH);
        await ctx.runMutation(internal.espnImport.insertEspnDraftBatch, {
          leagueId: args.leagueId,
          seasonId,
          draftPicks: batch,
        });
      }

      let matchupCount = 0;
      for (const week of weeks) {
        const weekSchedule = await fetchEspnWeekMatchups(args.espnLeagueId, args.year, week, auth);
        const weekMatchups = matchupsFromEspnWeekSchedule(weekSchedule, week);
        for (let i = 0; i < weekMatchups.length; i += MATCHUP_BATCH) {
          const batch = weekMatchups.slice(i, i + MATCHUP_BATCH);
          const result: { matchupCount: number } = await ctx.runMutation(
            internal.espnImport.insertEspnMatchupBatch,
            { leagueId: args.leagueId, seasonId, matchups: batch }
          );
          matchupCount += result.matchupCount;
        }
      }

      return {
        ok: true,
        year: args.year,
        matchupCount,
        draftPickCount: seasonDto.draftPicks.length,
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
 * Compatibility entry: plans, imports each year in-process via runAction, finalizes.
 * Prefer CLI looping importYear when this hits memory limits.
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

    const importedYears: number[] = [];
    for (const year of plan.completeYears) {
      const yearResult: { ok: boolean; error?: string } = await ctx.runAction(
        internal.espnImportActions.importYear,
        {
          leagueId: args.leagueId,
          espnLeagueId: args.espnLeagueId,
          year,
          swid: args.swid,
          espnS2: args.espnS2,
        }
      );
      if (!yearResult.ok) {
        return {
          ok: false,
          error: yearResult.error ?? `Failed importing ${year}`,
          importedYears,
          skippedIncompleteYears: plan.skippedIncompleteYears,
        };
      }
      importedYears.push(year);
    }

    await ctx.runAction(internal.espnImportActions.finalizeBackfill, {
      leagueId: args.leagueId,
      espnLeagueId: args.espnLeagueId,
    });

    return {
      ok: true,
      espnLeagueId: args.espnLeagueId,
      importedYears,
      skippedIncompleteYears: plan.skippedIncompleteYears,
    };
  },
});
