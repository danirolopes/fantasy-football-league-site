import { describe, expect, it } from 'vitest';
import { teardownPolicyForProvider } from './seasonTeardown';
import { importProfileForProvider } from './archiveSeasonWriter';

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
