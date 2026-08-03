import { describe, expect, it } from 'vitest';
import { canMergeOwnerGroup, canMergeOwners } from './ownerMergeRules';

describe('canMergeOwners', () => {
  it('allows when neither Owner is Claimed', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'b',
        survivorClaimed: false,
        loserClaimed: false,
      })
    ).toEqual({ ok: true, moveClaimFromLoserIds: [] });
  });

  it('allows when only the survivor is Claimed', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'b',
        survivorClaimed: true,
        loserClaimed: false,
      })
    ).toEqual({ ok: true, moveClaimFromLoserIds: [] });
  });

  it('allows when only the loser is Claimed and moves that Claim', () => {
    expect(
      canMergeOwners({
        survivorId: 'a',
        loserId: 'b',
        survivorClaimed: false,
        loserClaimed: true,
      })
    ).toEqual({ ok: true, moveClaimFromLoserIds: ['b'] });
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

describe('canMergeOwnerGroup', () => {
  it('allows merging several unclaimed losers into an unclaimed survivor', () => {
    expect(
      canMergeOwnerGroup({
        survivorId: 'a',
        loserIds: ['b', 'c'],
        claimedOwnerIds: [],
      })
    ).toEqual({ ok: true, moveClaimFromLoserIds: [] });
  });

  it('moves a single Claim from one loser when survivor is unclaimed', () => {
    expect(
      canMergeOwnerGroup({
        survivorId: 'a',
        loserIds: ['b', 'c'],
        claimedOwnerIds: ['c'],
      })
    ).toEqual({ ok: true, moveClaimFromLoserIds: ['c'] });
  });

  it('blocks when two losers are Claimed', () => {
    expect(
      canMergeOwnerGroup({
        survivorId: 'a',
        loserIds: ['b', 'c'],
        claimedOwnerIds: ['b', 'c'],
      })
    ).toEqual({ ok: false, reason: 'both_claimed' });
  });

  it('blocks when survivor and a loser are Claimed', () => {
    expect(
      canMergeOwnerGroup({
        survivorId: 'a',
        loserIds: ['b', 'c'],
        claimedOwnerIds: ['a', 'b'],
      })
    ).toEqual({ ok: false, reason: 'both_claimed' });
  });

  it('dedupes loser ids and ignores survivor in the loser list', () => {
    expect(
      canMergeOwnerGroup({
        survivorId: 'a',
        loserIds: ['b', 'b', 'a'],
        claimedOwnerIds: [],
      })
    ).toEqual({ ok: true, moveClaimFromLoserIds: [] });
  });

  it('rejects an empty loser list', () => {
    expect(
      canMergeOwnerGroup({
        survivorId: 'a',
        loserIds: [],
        claimedOwnerIds: [],
      })
    ).toEqual({ ok: false, reason: 'no_losers' });
  });
});
