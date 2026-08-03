/**
 * Provision Watch Your Mouth + import NFL Fantasy seasons 2015–2021 into Convex.
 *
 * Usage: node --experimental-strip-types script/import-wyml-nfl.mjs
 * Requires: convex dev deployment configured (.env.local).
 */
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSeasonImport } from '../convex/lib/nflFantasyImport.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_ROOT = join(ROOT, 'data', 'WatchYourMouthLeague');
const PUBLIC_LOGOS = join(ROOT, 'client', 'public', 'archive', 'wyml', 'logos');
const YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021];
const MATCHUP_BATCH = 3;

function log(message) {
  console.error(`[import-wyml] ${message}`);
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
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(out.trim() || 'null');
}

function copyLogos() {
  const srcDir = join(DATA_ROOT, 'assets', 'logos');
  mkdirSync(PUBLIC_LOGOS, { recursive: true });
  for (const name of readdirSync(srcDir)) {
    if (!name.endsWith('.png')) {
      continue;
    }
    copyFileSync(join(srcDir, name), join(PUBLIC_LOGOS, name));
  }
  log(`Copied logos → client/public/archive/wyml/logos`);
}

function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function loadMatchups(yearDir) {
  const matchups = [];
  for (const entry of readdirSync(yearDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    if (!/^\d+$/.test(entry.name)) {
      continue;
    }
    const weekDir = join(yearDir, entry.name);
    for (const file of readdirSync(weekDir)) {
      if (!file.endsWith('.json')) {
        continue;
      }
      matchups.push(loadJson(join(weekDir, file)));
    }
  }
  matchups.sort((a, b) => a.week - b.week);
  return matchups;
}

function buildYear(year) {
  const yearDir = join(DATA_ROOT, String(year));
  const logoManifest = loadJson(join(DATA_ROOT, 'assets', 'logos', 'manifest.json'));
  return buildSeasonImport({
    year,
    owners: loadJson(join(yearDir, 'owners.json')),
    regularSeason: loadJson(join(yearDir, 'regular_season.json')),
    playoffs: loadJson(join(yearDir, 'playoffs.json')),
    draft: loadJson(join(yearDir, 'draft.json')),
    matchups: loadMatchups(yearDir),
    logoManifest,
  });
}

function main() {
  if (!existsSync(join(ROOT, '.env.local'))) {
    log('Missing .env.local — run pnpm run setup first');
    process.exit(1);
  }

  copyLogos();

  const league = convexRun('archiveBootstrap:ensureWatchYourMouthLeague', {}, { push: true });
  log(`League ${league.slug} (${league.leagueId}) created=${league.created}`);

  const summary = [];

  for (const year of YEARS) {
    log(`Importing ${year}…`);
    // Chunked clear — full-season delete exceeds Convex's 4096-read limit (lineup slots).
    for (;;) {
      const cleared = convexRun('nflImport:clearNflSeasonChunk', {
        leagueId: league.leagueId,
        year,
      });
      if (cleared.done) {
        if (cleared.existed) {
          log(`  ${year}: cleared prior season`);
        }
        break;
      }
      log(`  ${year}: clearing… removed ${cleared.deletedMatchups} matchups`);
    }

    const season = buildYear(year);
    const { seasonId, teamCount } = convexRun('nflImport:importNflSeasonTeams', {
      leagueId: league.leagueId,
      year: season.year,
      externalSeasonId: season.externalSeasonId,
      teams: season.teams,
    });

    let matchupCount = 0;
    let lineupSlotCount = 0;
    for (let i = 0; i < season.matchups.length; i += MATCHUP_BATCH) {
      const batch = season.matchups.slice(i, i + MATCHUP_BATCH);
      const result = convexRun('nflImport:importNflMatchupBatch', {
        leagueId: league.leagueId,
        seasonId,
        matchups: batch,
      });
      matchupCount += result.matchupCount;
      lineupSlotCount += result.lineupSlotCount;
    }

    const draft = convexRun('nflImport:importNflDraftBatch', {
      leagueId: league.leagueId,
      seasonId,
      draftPicks: season.draftPicks,
    });

    const row = {
      year,
      seasonId,
      teamCount,
      matchupCount,
      lineupSlotCount,
      draftPickCount: draft.draftPickCount,
    };
    summary.push(row);
    log(
      `  ${year}: teams=${teamCount} matchups=${matchupCount} slots=${lineupSlotCount} draft=${draft.draftPickCount}`
    );
  }

  const outPath = join(ROOT, '.scratch', 'league-archive-rebuild', 'wyml-import-summary.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify({ league, seasons: summary }, null, 2));
  log(`Wrote ${outPath}`);
  console.log(JSON.stringify({ league, seasons: summary }, null, 2));
}

main();
