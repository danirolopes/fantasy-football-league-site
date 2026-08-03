/**
 * Pure Owner-merge Claim collision rules (ticket 07 / CONTEXT).
 * Merge when more than one Owner in the set is Claimed is blocked until Admin removes Claims.
 */

export type OwnerMergeClaimCheck =
  | { ok: true; moveClaimFromLoserIds: string[] }
  | { ok: false; reason: 'both_claimed' | 'same_owner' | 'no_losers' };

export function canMergeOwners(args: {
  survivorId: string;
  loserId: string;
  survivorClaimed: boolean;
  loserClaimed: boolean;
}): OwnerMergeClaimCheck {
  return canMergeOwnerGroup({
    survivorId: args.survivorId,
    loserIds: [args.loserId],
    claimedOwnerIds: [
      ...(args.survivorClaimed ? [args.survivorId] : []),
      ...(args.loserClaimed ? [args.loserId] : []),
    ],
  });
}

/** Multi-loser merge: at most one Claim among survivor + losers. */
export function canMergeOwnerGroup(args: {
  survivorId: string;
  loserIds: string[];
  claimedOwnerIds: string[];
}): OwnerMergeClaimCheck {
  const uniqueLosers = [...new Set(args.loserIds)].filter((id) => id !== args.survivorId);
  if (uniqueLosers.length === 0) {
    return { ok: false, reason: args.loserIds.length === 0 ? 'no_losers' : 'same_owner' };
  }

  const claimed = new Set(args.claimedOwnerIds.map(String));
  const setIds = [args.survivorId, ...uniqueLosers];
  const claimedInSet = setIds.filter((id) => claimed.has(String(id)));
  if (claimedInSet.length > 1) {
    return { ok: false, reason: 'both_claimed' };
  }

  const moveClaimFromLoserIds = uniqueLosers.filter((id) => claimed.has(String(id)));
  return { ok: true, moveClaimFromLoserIds };
}
