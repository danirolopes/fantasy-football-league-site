/**
 * Backfill Watch Your Mouth Sleeper seasons (2022–2026 chain) into Convex.
 * Team logos are downloaded into Convex file storage during backfill/sync.
 *
 * Usage:
 *   pnpm run import:wyml-sleeper            # local/dev (.env.local)
 *   pnpm run import:wyml-sleeper -- --prod  # production (or set CONVEX_DEPLOY_KEY)
 *
 * Prod requires:
 *   - functions already deployed (`npx convex deploy` / Vercel)
 *   - PLATFORM_ADMIN_EMAILS set on the Convex deployment (first email is the bootstrap actor)
 * `convex run --push` is not allowed on production.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WYML_SLEEPER_LEAGUE_ID = '1317214286652657664';
const targetProd =
  process.argv.includes('--prod') || Boolean(process.env.CONVEX_DEPLOY_KEY?.trim());

function log(message) {
  console.error(`[import-wyml-sleeper] ${message}`);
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

function main() {
  if (!targetProd && !existsSync(join(ROOT, '.env.local'))) {
    log('Missing .env.local — run pnpm run setup first');
    process.exit(1);
  }

  if (targetProd) {
    log('Targeting production (no --push; deploy functions first if needed)');
  }
  logPlatformAdminEmails();

  const league = convexRun('archiveBootstrap:ensureWatchYourMouthLeague', {}, { push: true });
  log(`League ${league.slug} (${league.leagueId}) created=${league.created}`);

  log(`Backfilling Sleeper from ${WYML_SLEEPER_LEAGUE_ID}…`);
  const result = convexRun('sleeperSync:backfillWatchYourMouth', {
    leagueId: league.leagueId,
    sleeperLeagueId: WYML_SLEEPER_LEAGUE_ID,
  });

  const summaryPath = join(
    ROOT,
    '.scratch/league-archive-rebuild/wyml-sleeper-import-summary.json'
  );
  writeFileSync(
    summaryPath,
    JSON.stringify(
      {
        leagueId: league.leagueId,
        slug: league.slug,
        sleeperLeagueId: WYML_SLEEPER_LEAGUE_ID,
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
