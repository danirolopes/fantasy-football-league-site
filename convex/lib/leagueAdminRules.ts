/**
 * Pure League Admin succession guards (ticket 12 / Members settings grill).
 * Demote/remove of the last League Admin is blocked unless a Platform Admin acts.
 */

export function wouldLeaveZeroLeagueAdmins(args: {
  activeAdminUserIds: readonly string[];
  targetUserId: string;
  targetIsAdmin: boolean;
}): boolean {
  if (!args.targetIsAdmin) {
    return false;
  }
  return !args.activeAdminUserIds.some((id) => id !== args.targetUserId);
}

export function canChangeLeagueAdminRole(args: {
  activeAdminUserIds: readonly string[];
  targetUserId: string;
  targetIsAdmin: boolean;
  nextRole: 'admin' | 'member';
  actorIsPlatformAdmin: boolean;
}): { ok: true } | { ok: false; reason: 'last_admin' } {
  if (args.nextRole === 'admin') {
    return { ok: true };
  }
  if (
    wouldLeaveZeroLeagueAdmins({
      activeAdminUserIds: args.activeAdminUserIds,
      targetUserId: args.targetUserId,
      targetIsAdmin: args.targetIsAdmin,
    }) &&
    !args.actorIsPlatformAdmin
  ) {
    return { ok: false, reason: 'last_admin' };
  }
  return { ok: true };
}

export function canRemoveLeagueMember(args: {
  activeAdminUserIds: readonly string[];
  targetUserId: string;
  targetIsAdmin: boolean;
  actorIsPlatformAdmin: boolean;
}): { ok: true } | { ok: false; reason: 'last_admin' } {
  if (
    wouldLeaveZeroLeagueAdmins({
      activeAdminUserIds: args.activeAdminUserIds,
      targetUserId: args.targetUserId,
      targetIsAdmin: args.targetIsAdmin,
    }) &&
    !args.actorIsPlatformAdmin
  ) {
    return { ok: false, reason: 'last_admin' };
  }
  return { ok: true };
}
