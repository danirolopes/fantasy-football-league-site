/**
 * Backfill ESPN Fantasy seasons into an existing League (history import only).
 *
 * ESPN HTTP fetches run in Node (avoids Convex action 64MB limit). Convex is
 * used only for overlap checks + archive writes. Team logo URLs are stored as
 * remote URLs (dead hosts fall back to empty/placeholder in UI).
 *
 * Usage:
 *   pnpm run import:espn -- --slug <league-slug> --espn-league-id <id>
 *   pnpm run import:espn -- [--prod]   # defaults: esportes-americanos + 143823
 *
 * Auth: ESPN_SWID + ESPN_S2 in .env.local (never stored in Convex).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildEspnSeasonImport,
  harvestEspnPlayersFromSchedule,
  isEspnSeasonComplete,
  matchupsFromEspnWeekSchedule,
  weeksFromEspnSchedule,
} from '../convex/lib/espnImport.ts';
import { readEnvFile } from './env-file.mjs';
import {
  fetchEspnPlayerInfo,
  fetchEspnSeasonBundle,
  fetchEspnWeekMatchups,
} from './espn-fetch.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SLUG = 'esportes-americanos';
const DEFAULT_ESPN_LEAGUE_ID = '143823';
const MATCHUP_BATCH = 2;
const DRAFT_BATCH = 50;
const PROBE_START_YEAR = 2015;
const targetProd =
  process.argv.includes('--prod') || Boolean(process.env.CONVEX_DEPLOY_KEY?.trim());

function log(message) {
  console.error(`[import-espn] ${message}`);
}

function usage() {
  log(`Usage:
  pnpm run import:espn -- --slug <league-slug> --espn-league-id <id> [--prod]
  pnpm run import:espn -- [--prod]   # esportes-americanos + 143823 defaults`);
}

/** Parse `--flag value` or `--flag=value`. Bare flags (e.g. --prod) are ignored here. */
function parseArgs(argv) {
  /** @type {Record<string, string>} */
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg?.startsWith('--') || arg === '--') {
      continue;
    }
    const body = arg.slice(2);
    const eq = body.indexOf('=');
    if (eq >= 0) {
      out[body.slice(0, eq)] = body.slice(eq + 1);
      continue;
    }
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      out[body] = next;
      i += 1;
    }
  }
  return out;
}

function convexCliArgs(baseArgs) {
  const cliArgs = [...baseArgs];
  if (targetProd && !process.env.CONVEX_DEPLOY_KEY?.trim()) {
    cliArgs.push('--prod');
  }
  return cliArgs;
}

function convexRun(functionName, args, { push = false } = {}) {
  const argsJson = JSON.stringify(args);
  const cliArgs = convexCliArgs(['convex', 'run', functionName, argsJson]);
  if (push && !targetProd) {
    cliArgs.push('--push');
  }
  try {
    const out = execFileSync('npx', cliArgs, {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    return JSON.parse(out.trim() || 'null');
  } catch (error) {
    const detail =
      error && typeof error === 'object' && 'stderr' in error && error.stderr
        ? String(error.stderr).trim()
        : '';
    throw new Error(
      detail || `convex run ${functionName} failed (exit ${error?.status ?? 'unknown'})`,
      { cause: error }
    );
  }
}

function loadEspnCookies() {
  const fileEnv = existsSync(join(ROOT, '.env.local')) ? readEnvFile(join(ROOT, '.env.local')) : {};
  const swid = (process.env.ESPN_SWID ?? fileEnv.ESPN_SWID ?? '').trim();
  const espnS2 = (process.env.ESPN_S2 ?? fileEnv.ESPN_S2 ?? '').trim();
  return { swid, espnS2 };
}

function resolveLeague(slug) {
  const league = convexRun('archiveBootstrap:getLeagueBySlug', { slug }, { push: true });
  if (!league) {
    throw new Error(
      `League slug "${slug}" not found. Provision it as Platform Admin before importing.`
    );
  }
  return {
    leagueId: league.leagueId,
    slug: league.slug,
    name: league.name,
  };
}

async function listReachableYears(espnLeagueId, auth) {
  const end = new Date().getUTCFullYear() + 1;
  const years = [];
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

async function importYear(leagueId, espnLeagueId, year, auth) {
  const bundle = await fetchEspnSeasonBundle(espnLeagueId, year, auth);
  if (!bundle || !isEspnSeasonComplete(bundle)) {
    throw new Error(`ESPN season ${year} is missing or incomplete`);
  }

  const weeks = weeksFromEspnSchedule(bundle.schedule);
  /** @type {Map<string, { playerId: string, fullName: string, defaultPosition: string }>} */
  const players = new Map();

  // Clear existing ESPN season children (same-provider rewrite).
  for (;;) {
    const cleared = convexRun('espnImport:clearEspnSeasonChildrenChunk', {
      leagueId,
      year,
    });
    if (cleared.done) {
      break;
    }
  }

  // Harvest names from lineups while writing matchups week-by-week.
  let matchupCount = 0;
  let lineupSlotCount = 0;

  // Build teams/draft first without schedule; matchups inserted after teams exist.
  const seasonDto = buildEspnSeasonImport({
    espnLeagueId,
    league: { ...bundle, schedule: [] },
    players,
    skipCompletenessCheck: true,
  });

  // Prefer remote logo URL as logoPath (Convex storage download is action-only).
  const teams = seasonDto.teams.map((team) => ({
    ...team,
    logoPath: team.logoUrl || team.logoPath,
  }));

  const teamsResult = convexRun('espnImport:upsertEspnSeasonTeams', {
    leagueId,
    year: seasonDto.year,
    externalSeasonId: seasonDto.externalSeasonId,
    status: seasonDto.status,
    teams,
  });
  const seasonId = teamsResult.seasonId;

  for (const week of weeks) {
    const weekSchedule = await fetchEspnWeekMatchups(espnLeagueId, year, week, auth);
    harvestEspnPlayersFromSchedule(weekSchedule, players);
    const weekMatchups = matchupsFromEspnWeekSchedule(weekSchedule, week);
    for (let i = 0; i < weekMatchups.length; i += MATCHUP_BATCH) {
      const batch = weekMatchups.slice(i, i + MATCHUP_BATCH);
      const result = convexRun('espnImport:insertEspnMatchupBatch', {
        leagueId,
        seasonId,
        matchups: batch,
      });
      matchupCount += result.matchupCount;
      lineupSlotCount += result.lineupSlotCount;
    }
  }

  // Draft names: lineup harvest first, then kona for remaining ids.
  // Positive ids only for kona (D/ST are negative and resolved via abbrev map).
  const draftIds = (bundle.draftDetail?.picks ?? [])
    .map((pick) => pick.playerId)
    .filter((id) => typeof id === 'number' && id > 0);
  const missing = draftIds.filter((id) => {
    const info = players.get(String(id));
    return !info || info.fullName.startsWith('Player ');
  });
  if (missing.length > 0) {
    const fetched = await fetchEspnPlayerInfo(year, missing, auth);
    for (const [id, info] of fetched) {
      players.set(id, info);
    }
  }

  const draftDto = buildEspnSeasonImport({
    espnLeagueId,
    league: { ...bundle, schedule: [] },
    players,
    skipCompletenessCheck: true,
  });

  let draftPickCount = 0;
  for (let i = 0; i < draftDto.draftPicks.length; i += DRAFT_BATCH) {
    const batch = draftDto.draftPicks.slice(i, i + DRAFT_BATCH);
    const result = convexRun('espnImport:insertEspnDraftBatch', {
      leagueId,
      seasonId,
      draftPicks: batch,
    });
    draftPickCount += result.draftPickCount;
  }

  return { year, matchupCount, lineupSlotCount, draftPickCount };
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  const slug = (flags.slug ?? DEFAULT_SLUG).trim();
  const espnLeagueId = (flags['espn-league-id'] ?? DEFAULT_ESPN_LEAGUE_ID).trim();

  if (!slug || !espnLeagueId) {
    usage();
    process.exit(1);
  }
  if (!targetProd && !existsSync(join(ROOT, '.env.local'))) {
    log('Missing .env.local — run pnpm run setup first');
    process.exit(1);
  }

  const auth = loadEspnCookies();
  if (!auth.swid || !auth.espnS2) {
    log('Missing ESPN_SWID / ESPN_S2 (set in .env.local or the environment)');
    process.exit(1);
  }

  if (targetProd) {
    log('Targeting production (no --push; deploy functions first if needed)');
  }

  let league;
  try {
    league = resolveLeague(slug);
  } catch (error) {
    log(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
  log(`League ${league.slug}${league.name ? ` (${league.name})` : ''} ${league.leagueId}`);

  log(`Discovering ESPN years for ${espnLeagueId}…`);
  const reachable = await listReachableYears(espnLeagueId, auth);
  const completeYears = [];
  const skippedIncompleteYears = [];
  for (const year of reachable) {
    const bundle = await fetchEspnSeasonBundle(espnLeagueId, year, auth);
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
    log('No complete ESPN seasons found');
    process.exit(1);
  }

  const existing = convexRun('espnImport:listSeasonYearsForLeague', {
    leagueId: league.leagueId,
  });
  const foreignOverlaps = completeYears.filter((year) => {
    const row = existing.find((s) => s.year === year);
    return row && row.provider !== 'espn';
  });
  if (foreignOverlaps.length > 0) {
    log(
      `Fail-on-overlap: Season(s) already exist for other Provider(s) in year(s) ${foreignOverlaps.join(', ')}`
    );
    process.exit(1);
  }

  /** @type {Array<{ year: number, matchupCount: number, lineupSlotCount: number, draftPickCount: number }>} */
  const yearResults = [];
  for (const year of completeYears.toSorted((a, b) => a - b)) {
    log(`Importing ${year}…`);
    const result = await importYear(league.leagueId, espnLeagueId, year, auth);
    yearResults.push(result);
    log(
      `  ${year}: matchups=${result.matchupCount} lineupSlots=${result.lineupSlotCount} draftPicks=${result.draftPickCount}`
    );
  }

  convexRun('espnImport:setEspnLeaguePointer', {
    leagueId: league.leagueId,
    espnExternalLeagueId: espnLeagueId,
  });

  const summary = {
    leagueId: league.leagueId,
    slug: league.slug,
    espnLeagueId,
    result: {
      ok: true,
      espnLeagueId,
      importedYears: yearResults.map((r) => r.year),
      skippedIncompleteYears,
      yearResults,
    },
    importedAt: new Date().toISOString(),
  };
  const summaryPath = join(
    ROOT,
    `.scratch/espn-provider-import/${league.slug}-espn-import-summary.json`
  );
  writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  log(`Summary → ${summaryPath}`);
  log(
    `OK espnLeagueId=${espnLeagueId} years=${summary.result.importedYears.join(',')}` +
      (skippedIncompleteYears.length
        ? ` skippedIncomplete=${skippedIncompleteYears.join(',')}`
        : '')
  );
}

main().catch((error) => {
  log(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
