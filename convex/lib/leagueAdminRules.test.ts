import { describe, expect, it } from 'vitest';
import {
  canChangeLeagueAdminRole,
  canRemoveLeagueMember,
  joinRoleWhenMembersExist,
  wouldLeaveZeroLeagueAdmins,
} from './leagueAdminRules';

describe('wouldLeaveZeroLeagueAdmins', () => {
  it('is false when the target is not a League Admin', () => {
    expect(
      wouldLeaveZeroLeagueAdmins({
        activeAdminUserIds: ['a1'],
        targetUserId: 'm1',
        targetIsAdmin: false,
      })
    ).toBe(false);
  });

  it('is false when another League Admin remains', () => {
    expect(
      wouldLeaveZeroLeagueAdmins({
        activeAdminUserIds: ['a1', 'a2'],
        targetUserId: 'a1',
        targetIsAdmin: true,
      })
    ).toBe(false);
  });

  it('is true when the target is the only League Admin', () => {
    expect(
      wouldLeaveZeroLeagueAdmins({
        activeAdminUserIds: ['a1'],
        targetUserId: 'a1',
        targetIsAdmin: true,
      })
    ).toBe(true);
  });
});

describe('canChangeLeagueAdminRole', () => {
  it('allows promote to League Admin', () => {
    expect(
      canChangeLeagueAdminRole({
        activeAdminUserIds: ['a1'],
        targetUserId: 'm1',
        targetIsAdmin: false,
        nextRole: 'admin',
        actorIsPlatformAdmin: false,
      })
    ).toEqual({ ok: true });
  });

  it('blocks demoting the last League Admin unless Platform Admin', () => {
    expect(
      canChangeLeagueAdminRole({
        activeAdminUserIds: ['a1'],
        targetUserId: 'a1',
        targetIsAdmin: true,
        nextRole: 'member',
        actorIsPlatformAdmin: false,
      })
    ).toEqual({ ok: false, reason: 'last_admin' });

    expect(
      canChangeLeagueAdminRole({
        activeAdminUserIds: ['a1'],
        targetUserId: 'a1',
        targetIsAdmin: true,
        nextRole: 'member',
        actorIsPlatformAdmin: true,
      })
    ).toEqual({ ok: true });
  });
});

describe('canRemoveLeagueMember', () => {
  it('allows removing a non-admin Member', () => {
    expect(
      canRemoveLeagueMember({
        activeAdminUserIds: ['a1'],
        targetUserId: 'm1',
        targetIsAdmin: false,
        actorIsPlatformAdmin: false,
      })
    ).toEqual({ ok: true });
  });

  it('blocks removing the last League Admin unless Platform Admin', () => {
    expect(
      canRemoveLeagueMember({
        activeAdminUserIds: ['a1'],
        targetUserId: 'a1',
        targetIsAdmin: true,
        actorIsPlatformAdmin: false,
      })
    ).toEqual({ ok: false, reason: 'last_admin' });

    expect(
      canRemoveLeagueMember({
        activeAdminUserIds: ['a1'],
        targetUserId: 'a1',
        targetIsAdmin: true,
        actorIsPlatformAdmin: true,
      })
    ).toEqual({ ok: true });
  });
});

describe('joinRoleWhenMembersExist', () => {
  it('makes the first joiner League Admin when there is no admin yet', () => {
    expect(joinRoleWhenMembersExist([])).toBe('admin');
    expect(joinRoleWhenMembersExist([{ role: 'member' }])).toBe('admin');
  });

  it('joins as Member when a League Admin already exists', () => {
    expect(joinRoleWhenMembersExist([{ role: 'admin' }])).toBe('member');
    expect(
      joinRoleWhenMembersExist([{ role: 'admin' }, { role: 'member' }, { role: 'member' }])
    ).toBe('member');
  });
});
