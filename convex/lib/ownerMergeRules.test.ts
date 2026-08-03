import { describe, expect, it } from 'vitest';
import { canMergeOwners } from './ownerMergeRules';

describe('canMergeOwners', () => {
  it('allows when neither Owner is Claimed', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'b',
        survivorClaimed: false,
        loserClaimed: false,
      })
    ).toEqual({ ok: true, moveClaimFromLoser: false });
  });

  it('allows when only the survivor is Claimed', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'b',
        survivorClaimed: true,
        loserClaimed: false,
      })
    ).toEqual({ ok: true, moveClaimFromLoser: false });
  });

  it('allows when only the loser is Claimed and moves that Claim', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'b',
        survivorClaimed: false,
        loserClaimed: true,
      })
    ).toEqual({ ok: true, moveClaimFromLoser: true });
  });

  it('blocks when both Owners are Claimed', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'b',
        survivorClaimed: true,
        loserClaimed: true,
      })
    ).toEqual({ ok: false, reason: 'both_claimed' });
  });

  it('rejects merging an Owner with itself', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'a',
        survivorClaimed: false,
        loserClaimed: false,
      })
    ).toEqual({ ok: false, reason: 'same_owner' });
  });
});
