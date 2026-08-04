import { describe, expect, it } from 'vitest';
import {
  getAppTitlePrefix,
  getFaviconHref,
  resolveAppBranding,
  resolveIsPrEnv,
  resolvePrNumberSync,
} from './app-branding.mjs';

describe('resolveIsPrEnv', () => {
  it('detects Vercel preview environments', () => {
    expect(resolveIsPrEnv({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(resolveIsPrEnv({ VERCEL_ENV: 'PREVIEW' })).toBe(true);
    expect(resolveIsPrEnv({ VERCEL_ENV: 'production' })).toBe(false);
  });

  it('detects Vercel PR id', () => {
    expect(resolveIsPrEnv({ VERCEL_GIT_PULL_REQUEST_ID: '51' })).toBe(true);
    expect(resolveIsPrEnv({ VERCEL_GIT_PULL_REQUEST_ID: '0' })).toBe(false);
  });
});

describe('resolvePrNumberSync', () => {
  it('prefers VITE_PR_NUMBER', () => {
    expect(resolvePrNumberSync({ VITE_PR_NUMBER: '42' })).toBe('42');
  });

  it('parses PR number from Vercel git pull request id', () => {
    expect(resolvePrNumberSync({ VERCEL_GIT_PULL_REQUEST_ID: '51' })).toBe('51');
  });

  it('parses common PR branch patterns', () => {
    expect(resolvePrNumberSync({ VERCEL_GIT_COMMIT_REF: 'pr-17' })).toBe('17');
    expect(resolvePrNumberSync({ VERCEL_GIT_COMMIT_REF: 'cursor/feature-pr-88' })).toBe('88');
    expect(resolvePrNumberSync({ VERCEL_GIT_COMMIT_REF: 'feature/pr/123' })).toBe('123');
  });
});

describe('resolveAppBranding', () => {
  it('prefixes PR titles and uses the PR favicon on Vercel preview', () => {
    const branding = resolveAppBranding({
      VERCEL_ENV: 'preview',
      VERCEL_GIT_PULL_REQUEST_ID: '51',
    });

    expect(branding.titlePrefix).toBe('[PR #51] Dev');
    expect(branding.faviconHref).toBe('/favicon-pr.png');
    expect(branding.isPrEnv).toBe(true);
  });

  it('prefixes PR titles when VITE_PR_NUMBER is set', () => {
    const branding = resolveAppBranding({
      VERCEL_ENV: 'preview',
      VITE_PR_NUMBER: '47',
    });

    expect(branding.titlePrefix).toBe('[PR #47] Dev');
    expect(branding.faviconHref).toBe('/favicon-pr.png');
    expect(branding.isPrEnv).toBe(true);
  });

  it('keeps production branding unchanged', () => {
    const branding = resolveAppBranding({
      VERCEL_ENV: 'production',
    });

    expect(getAppTitlePrefix(branding)).toBe('Fantasy HoF');
    expect(getFaviconHref(branding)).toBe('/favicon.png');
  });
});
