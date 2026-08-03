/**
 * Pure Claim uniqueness rules (ticket 07 / CONTEXT).
 * One Claim per Member per League; one Claiming Member per Owner.
 */

export type ClaimConflict =
  | { ok: true }
  | { ok: false; reason: 'owner_already_claimed' | 'member_already_claimed' };

export function canCreateClaim(args: {
  memberHasClaim: boolean;
  ownerHasClaim: boolean;
}): ClaimConflict {
  if (args.memberHasClaim) {
    return { ok: false, reason: 'member_already_claimed' };
  }
  if (args.ownerHasClaim) {
    return { ok: false, reason: 'owner_already_claimed' };
  }
  return { ok: true };
}

export function canDeleteComment(args: {
  actorUserId: string;
  authorUserId: string;
  isLeagueAdmin: boolean;
  isPlatformAdmin: boolean;
}): boolean {
  return args.actorUserId === args.authorUserId || args.isLeagueAdmin || args.isPlatformAdmin;
}
