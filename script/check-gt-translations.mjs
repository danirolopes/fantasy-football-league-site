#!/usr/bin/env node
/**
 * Cheap CI gate: committed GT locale files must exist and not be empty stubs.
 * Does not call the GT API — vite build stays free of GT secrets.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const REQUIRED = [{ locale: 'pt-BR', path: 'client/src/_gt/pt-BR.json' }];

let failed = false;

for (const { locale, path: rel } of REQUIRED) {
  const abs = resolve(ROOT, rel);
  let raw;
  try {
    raw = readFileSync(abs, 'utf8');
  } catch {
    console.error(`[translate:check] missing ${rel}`);
    failed = true;
    continue;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    console.error(`[translate:check] invalid JSON in ${rel}:`, error);
    failed = true;
    continue;
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    console.error(`[translate:check] ${rel} must be a JSON object`);
    failed = true;
    continue;
  }

  const keys = Object.keys(parsed);
  if (keys.length === 0) {
    console.error(
      `[translate:check] ${rel} is empty. Run \`pnpm run translate\` (after \`pnpm exec gt auth\`) and commit the filled ${locale} file.`
    );
    failed = true;
  } else {
    console.log(`[translate:check] ${rel}: ${keys.length} key(s)`);
  }
}

if (failed) {
  process.exit(1);
}
