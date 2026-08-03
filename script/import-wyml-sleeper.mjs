/**
 * Backfill Watch Your Mouth Sleeper seasons (2022–2026 chain) into Convex.
 * Team logos are downloaded into Convex file storage during backfill/sync.
 *
 * Usage: node --experimental-strip-types script/import-wyml-sleeper.mjs
 * Requires: convex dev deployment configured (.env.local).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WYML_SLEEPER_LEAGUE_ID = '1317214286652657664';

function log(message) {
  console.error(`[import-wyml-sleeper] ${message}`);
}

function convexRun(functionName, args, { push = false } = {}) {
  const argsJson = JSON.stringify(args);
  const cliArgs = ['convex', 'run', functionName, argsJson];
  if (push) {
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
  if (!existsSync(join(ROOT, '.env.local'))) {
    log('Missing .env.local — run pnpm run setup first');
    process.exit(1);
  }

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
