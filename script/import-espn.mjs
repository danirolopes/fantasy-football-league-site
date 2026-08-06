/**
 * Backfill ESPN Fantasy seasons into an existing League (history import only).
 *
 * Thin CLI: resolve League slug, then run Convex Node action `backfillLeague`
 * (ESPN HTTP + archive writes). Cookies are action args only — never stored.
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
import { readEnvFile } from './env-file.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SLUG = 'esportes-americanos';
const DEFAULT_ESPN_LEAGUE_ID = '143823';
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

function redactSecrets(text, auth) {
  let out = text;
  if (auth.swid) {
    out = out.split(auth.swid).join('[REDACTED_SWID]');
  }
  if (auth.espnS2) {
    out = out.split(auth.espnS2).join('[REDACTED_ESPN_S2]');
  }
  return out;
}

function convexRun(functionName, args, { push = false, auth = null } = {}) {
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
        : error instanceof Error
          ? error.message
          : String(error);
    const safe = auth ? redactSecrets(detail, auth) : detail;
    throw new Error(safe || `convex run ${functionName} failed`, { cause: error });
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

function main() {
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
  log(`Running Convex ESPN backfill for league id ${espnLeagueId}…`);

  const started = Date.now();
  let result;
  try {
    result = convexRun(
      'espnImportActions:backfillLeague',
      {
        leagueId: league.leagueId,
        espnLeagueId,
        swid: auth.swid,
        espnS2: auth.espnS2,
      },
      { auth }
    );
  } catch (error) {
    log(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }

  if (!result?.ok) {
    log(result?.error ?? 'ESPN backfill failed');
    process.exit(1);
  }

  const elapsedSec = ((Date.now() - started) / 1000).toFixed(1);
  const summary = {
    leagueId: league.leagueId,
    slug: league.slug,
    espnLeagueId,
    result: {
      ok: true,
      espnLeagueId: result.espnLeagueId ?? espnLeagueId,
      importedYears: result.importedYears ?? [],
      skippedIncompleteYears: result.skippedIncompleteYears ?? [],
      yearResults: result.yearResults ?? [],
    },
    importedAt: new Date().toISOString(),
    elapsedSeconds: Number(elapsedSec),
  };
  const summaryPath = join(
    ROOT,
    `.scratch/espn-provider-import/${league.slug}-espn-import-summary.json`
  );
  writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  log(`Summary → ${summaryPath}`);
  for (const year of summary.result.yearResults) {
    log(
      `  ${year.year}: matchups=${year.matchupCount} lineupSlots=${year.lineupSlotCount} draftPicks=${year.draftPickCount}`
    );
  }
  log(
    `OK espnLeagueId=${espnLeagueId} years=${summary.result.importedYears.join(',')} ` +
      `elapsed=${elapsedSec}s` +
      (summary.result.skippedIncompleteYears.length
        ? ` skippedIncomplete=${summary.result.skippedIncompleteYears.join(',')}`
        : '')
  );
}

main();
