import { describe, expect, it } from 'vitest';
import { isSleeperSyncStale, isTuesdaySixAmEastern, STALE_MS } from './sleeperSchedule';

describe('isTuesdaySixAmEastern', () => {
  it('returns true for a known Tuesday 6am ET instant', () => {
    // 2026-08-04 10:00 UTC = 6:00 America/New_York (EDT)
    expect(isTuesdaySixAmEastern(new Date('2026-08-04T10:00:00.000Z'))).toBe(true);
  });

  it('returns false outside the hour', () => {
    expect(isTuesdaySixAmEastern(new Date('2026-08-04T11:00:00.000Z'))).toBe(false);
    expect(isTuesdaySixAmEastern(new Date('2026-08-05T10:00:00.000Z'))).toBe(false);
  });
});

describe('isSleeperSyncStale', () => {
  it('is stale after 8 days', () => {
    const now = 1_700_000_000_000;
    expect(isSleeperSyncStale(now - STALE_MS - 1, now)).toBe(true);
    expect(isSleeperSyncStale(now - STALE_MS + 1, now)).toBe(false);
    expect(isSleeperSyncStale(null, now)).toBe(false);
  });
});
