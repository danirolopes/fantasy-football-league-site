import { describe, expect, it } from 'vitest';
import { importProfileForProvider } from './archiveSeasonWriter';
import { CLEAR_MATCHUP_CHUNK } from './clearSeasonHistory';
import { teardownPolicyForProvider } from './seasonTeardown';

describe('Provider import profile (ADR 0008)', () => {
  it('keys teardown and Owner strategy by Provider', () => {
    expect(teardownPolicyForProvider('nfl_fantasy')).toBe('replaceIncludingOrphanOwners');
    expect(teardownPolicyForProvider('sleeper')).toBe('replaceChildrenKeepOwners');
    expect(teardownPolicyForProvider('espn')).toBe('replaceChildrenKeepOwners');
    expect(importProfileForProvider('nfl_fantasy').ownerStrategy).toBe('alwaysInsert');
    expect(importProfileForProvider('sleeper').ownerStrategy).toBe('upsertByExternalId');
    expect(importProfileForProvider('espn').ownerStrategy).toBe('upsertByExternalId');
  });
});

describe('clearSeasonMatchupChunk sizing', () => {
  it('clears more than four matchups per chunk (under 4096-op budget)', () => {
    // ESPN re-import used to spend ~28 mutation RTTs at chunk=4 for 112 matchups.
    // chunk=48 → ~3 clear calls; ~48×45 slots ≈ 2.2k ops, still under Convex's 4096 limit.
    expect(CLEAR_MATCHUP_CHUNK).toBeGreaterThan(4);
    expect(CLEAR_MATCHUP_CHUNK).toBe(48);
  });
});
