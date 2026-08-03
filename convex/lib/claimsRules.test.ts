import { describe, expect, it } from 'vitest';
import { canCreateClaim, canDeleteComment } from './claimsRules';

describe('canCreateClaim', () => {
  it('allows when neither Member nor Owner has a Claim', () => {
    expect(canCreateClaim({ memberHasClaim: false, ownerHasClaim: false })).toEqual({
      ok: true,
    });
  });

  it('rejects when the Member already has a Claim in the League', () => {
    expect(canCreateClaim({ memberHasClaim: true, ownerHasClaim: false })).toEqual({
      ok: false,
      reason: 'member_already_claimed',
    });
  });

  it('rejects when the Owner is already Claimed', () => {
    expect(canCreateClaim({ memberHasClaim: false, ownerHasClaim: true })).toEqual({
      ok: false,
      reason: 'owner_already_claimed',
    });
  });
});

describe('canDeleteComment', () => {
  it('allows the author', () => {
    expect(
      canDeleteComment({
        actorUserId: 'u1',
        authorUserId: 'u1',
        isLeagueAdmin: false,
        isPlatformAdmin: false,
      })
    ).toBe(true);
  });

  it('allows League Admin and Platform Admin', () => {
    expect(
      canDeleteComment({
        actorUserId: 'admin',
        authorUserId: 'u1',
        isLeagueAdmin: true,
        isPlatformAdmin: false,
      })
    ).toBe(true);
    expect(
      canDeleteComment({
        actorUserId: 'platform',
        authorUserId: 'u1',
        isLeagueAdmin: false,
        isPlatformAdmin: true,
      })
    ).toBe(true);
  });

  it('rejects other Members', () => {
    expect(
      canDeleteComment({
        actorUserId: 'u2',
        authorUserId: 'u1',
        isLeagueAdmin: false,
        isPlatformAdmin: false,
      })
    ).toBe(false);
  });
});
