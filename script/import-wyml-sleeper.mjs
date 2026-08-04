/**
 * Backfill Sleeper seasons into a League via the previous_league_id chain.
 * Team logos are downloaded into Convex file storage during backfill/sync.
 *
 * Usage:
 *   pnpm run import:wyml-sleeper -- --slug <league-slug> --sleeper-league-id <id>
 *   pnpm run import:wyml-sleeper -- --slug <league-slug> --sleeper-league-id <id> --prod
 *
 * Defaults (Watch Your Mouth bootstrap):
 *   pnpm run import:wyml-sleeper            # slug=wyml + known Sleeper id
 *   pnpm run import:wyml-sleeper -- --prod
 *
 * Prod requires:
 *   - functions already deployed (`npx convex deploy` / Vercel)
 *   - PLATFORM_ADMIN_EMAILS set on the Convex deployment (WYML bootstrap only)
 * `convex run --push` is not allowed on production.
 *
 * Non-wyml Leagues must already exist (Platform Admin provision). Use the
 * current-season Sleeper league id; backfill walks previous seasons.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WYML_SLUG = 'wyml';
const WYML_SLEEPER_LEAGUE_ID = '1317214286652657664';
const targetProd =
  process.argv.includes('--prod') || Boolean(process.env.CONVEX_DEPLOY_KEY?.trim());

function log(message) {
  console.error(`[import-sleeper] ${message}`);
}

function usage() {
  log(`Usage:
  pnpm run import:wyml-sleeper -- --slug <league-slug> --sleeper-league-id <id> [--prod]
  pnpm run import:wyml-sleeper -- [--prod]   # WYML defaults`);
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

function logPlatformAdminEmails() {
  try {
    const out = execFileSync(
      'npx',
      convexCliArgs(['convex', 'env', 'get', 'PLATFORM_ADMIN_EMAILS']),
      {
        cwd: ROOT,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    ).trim();
    log(`PLATFORM_ADMIN_EMAILS=${out || '(empty)'}`);
  } catch {
    log('PLATFORM_ADMIN_EMAILS=(unset or unreadable)');
  }
}

function convexRun(functionName, args, { push = false } = {}) {
  const argsJson = JSON.stringify(args);
  const cliArgs = convexCliArgs(['convex', 'run', functionName, argsJson]);
  // `convex run --push` is rejected on production deployments.
  if (push && !targetProd) {
    cliArgs.push('--push');
  }
  const out = execFileSync('npx', cliArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(out.trim() || 'null');
}

/**
 * @returns {{ leagueId: string, slug: string, name?: string, created: boolean }}
 */
function resolveLeague(slug) {
  if (slug === WYML_SLUG) {
    const league = convexRun('archiveBootstrap:ensureWatchYourMouthLeague', {}, { push: true });
    return {
      leagueId: league.leagueId,
      slug: league.slug,
      name: 'Watch Your Mouth',
      created: league.created,
    };
  }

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
    created: false,
  };
}

function main() {
  const flags = parseArgs(process.argv.slice(2));
  const slug = (flags.slug ?? WYML_SLUG).trim();
  const sleeperLeagueId = (
    flags['sleeper-league-id'] ?? (slug === WYML_SLUG ? WYML_SLEEPER_LEAGUE_ID : '')
  ).trim();

  if (!slug) {
    usage();
    log('Missing --slug');
    process.exit(1);
  }
  if (!sleeperLeagueId) {
    usage();
    log('Missing --sleeper-league-id (required for non-wyml leagues)');
    process.exit(1);
  }

  if (!targetProd && !existsSync(join(ROOT, '.env.local'))) {
    log('Missing .env.local — run pnpm run setup first');
    process.exit(1);
  }

  if (targetProd) {
    log('Targeting production (no --push; deploy functions first if needed)');
  }
  if (slug === WYML_SLUG) {
    logPlatformAdminEmails();
  }

  let league;
  try {
    league = resolveLeague(slug);
  } catch (error) {
    log(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
  log(
    `League ${league.slug}${league.name ? ` (${league.name})` : ''} ${league.leagueId}` +
      (league.created ? ' created=true' : '')
  );

  log(`Backfilling Sleeper from ${sleeperLeagueId}…`);
  const result = convexRun('sleeperSync:backfillLeague', {
    leagueId: league.leagueId,
    sleeperLeagueId,
  });

  const summaryPath = join(
    ROOT,
    `.scratch/league-archive-rebuild/${league.slug}-sleeper-import-summary.json`
  );
  writeFileSync(
    summaryPath,
    JSON.stringify(
      {
        leagueId: league.leagueId,
        slug: league.slug,
        sleeperLeagueId,
        result,
        importedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );
  log(`Summary → ${summaryPath}`);

  if (!result.ok) {
    log(`Backfill failed: ${result.error ?? 'unknown'}`);
    process.exit(1);
  }

  log(`OK activeId=${result.activeId} years=${(result.importedYears ?? []).join(',')}`);
}

main();
