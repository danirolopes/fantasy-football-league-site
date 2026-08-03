import { execSync } from 'node:child_process';

/** @type {Map<string, string> | null} */
let cachedEnv = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseConvexEnvList(output) {
  const map = new Map();
  for (const line of output.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }
    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1);
    map.set(key, value);
  }
  return map;
}

function fetchConvexEnvList() {
  try {
    return execSync('npx convex env list', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return '';
  }
}

export function invalidateConvexEnvCache() {
  cachedEnv = null;
}

export function loadConvexEnv({ force = false } = {}) {
  if (!force && cachedEnv) {
    return cachedEnv;
  }
  cachedEnv = parseConvexEnvList(fetchConvexEnvList());
  return cachedEnv;
}

export function convexEnvHas(name) {
  return loadConvexEnv().has(name);
}

export function readConvexEnv(name) {
  return loadConvexEnv().get(name);
}

export async function setConvexEnvVar(name, value, { attempts = 3 } = {}) {
  const escaped = value.replace(/"/g, '\\"');
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      execSync(`npx convex env set -- ${name} "${escaped}"`, { stdio: 'inherit' });
      invalidateConvexEnvCache();
      return true;
    } catch {
      await sleep(1000);
    }
  }
  return false;
}

export async function unsetConvexEnvVar(name) {
  try {
    execSync(`npx convex env remove ${name}`, { stdio: 'inherit' });
    invalidateConvexEnvCache();
  } catch {
    // ignore
  }
}
