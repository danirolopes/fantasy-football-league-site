#!/usr/bin/env node
// Downloads NFL Fantasy team logos referenced in data/<League>/*\/owners.json
// (teamLogo URLs) into data/<League>/assets/logos/ for first-party serving,
// and writes a manifest.json mapping each original URL to its local file.
//
// Usage: node scripts/extract-nfl-fantasy-logos.mjs [leagueDir]
//   leagueDir defaults to data/WatchYourMouthLeague
//
// Idempotent: files already on disk are not re-downloaded; the manifest is
// regenerated on every run so new seasons picked up later just extend it.

import { createHash } from "node:crypto";
import { readdir, readFile, mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const leagueDir = path.resolve(repoRoot, process.argv[2] ?? "data/WatchYourMouthLeague");
const outDir = path.join(leagueDir, "assets", "logos");
const manifestPath = path.join(outDir, "manifest.json");

const EXT_BY_CONTENT_TYPE = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
};

function filenameFor(url) {
  const { pathname } = new URL(url);
  const base = path.basename(pathname);
  // NFL CDN paths already carry unique names (content hash or avatar id);
  // fall back to a URL hash for anything unexpected.
  if (base && base.includes(".")) return base;
  const ext = path.extname(pathname) || ".img";
  return `${createHash("sha1").update(url).digest("hex").slice(0, 16)}${ext}`;
}

async function collectLogoUrls() {
  const years = (await readdir(leagueDir, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && /^\d{4}$/.test(d.name))
    .map((d) => d.name)
    .toSorted();

  const urls = new Map(); // url -> [ "year/ownerId", ... ]
  for (const year of years) {
    const ownersPath = path.join(leagueDir, year, "owners.json");
    try {
      await access(ownersPath);
    } catch {
      continue;
    }
    const owners = JSON.parse(await readFile(ownersPath, "utf8"));
    for (const [ownerId, owner] of Object.entries(owners)) {
      const url = owner.teamLogo;
      if (!url) continue;
      if (!urls.has(url)) urls.set(url, []);
      urls.get(url).push(`${year}/${ownerId}`);
    }
  }
  return urls;
}

// A previous run may have saved the file under an extension corrected from
// the CDN's content-type; match the base name with any known image extension.
async function findExisting(destPath) {
  const base = destPath.replace(/\.[^.]+$/, "");
  for (const ext of Object.values(EXT_BY_CONTENT_TYPE)) {
    const candidate = base + ext;
    try {
      await access(candidate);
      return candidate;
    } catch {
      // keep looking
    }
  }
  return null;
}

async function download(url, destPath) {
  const res = await fetch(url, { headers: { "user-agent": "league-archive-logo-fetch/1.0" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const contentType = res.headers.get("content-type")?.split(";")[0].trim() ?? "";
  if (!contentType.startsWith("image/")) {
    throw new Error(`unexpected content-type "${contentType}"`);
  }
  const body = Buffer.from(await res.arrayBuffer());
  // Trust the CDN's content-type over the URL suffix when they disagree.
  const typedExt = EXT_BY_CONTENT_TYPE[contentType];
  let finalPath = destPath;
  if (typedExt && path.extname(destPath) !== typedExt) {
    finalPath = destPath.replace(/\.[^.]+$/, typedExt);
  }
  await writeFile(finalPath, body);
  return finalPath;
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const urls = await collectLogoUrls();
  console.log(`Found ${urls.size} unique teamLogo URLs under ${path.relative(repoRoot, leagueDir)}`);

  const manifest = {};
  let downloaded = 0;
  let skipped = 0;
  const failures = [];

  for (const [url, refs] of urls) {
    const filename = filenameFor(url);
    const destPath = path.join(outDir, filename);
    const existing = await findExisting(destPath);
    if (existing) {
      skipped++;
      manifest[url] = { file: `assets/logos/${path.basename(existing)}`, refs };
      continue;
    }
    try {
      const finalPath = await download(url, destPath);
      downloaded++;
      console.log(`  fetched ${path.basename(finalPath)} (${refs.length} refs)`);
      manifest[url] = { file: `assets/logos/${path.basename(finalPath)}`, refs };
    } catch (err) {
      const error = String(err.message ?? err);
      failures.push({ url, error });
      console.error(`  FAILED ${url}: ${error}`);
      // Importers treat file:null as "fall back to initials/DEF.png".
      manifest[url] = { file: null, error, refs };
    }
  }

  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

  console.log(`\nDone: ${downloaded} downloaded, ${skipped} already present, ${failures.length} failed`);
  console.log(`Manifest: ${path.relative(repoRoot, manifestPath)}`);
  if (failures.length > 0) process.exitCode = 1;
}

await main();
