/**
 * Pure Owner-merge Claim collision rules (ticket 07 / CONTEXT).
 * Merge when both Owners are Claimed is blocked until Admin removes one Claim.
 */

export type OwnerMergeClaimCheck =
  | { ok: true; moveClaimFromLoser: boolean }
  | { ok: false; reason: 'both_claimed' | 'same_owner' };

export function canMergeOwners(args: {
  survivorId: string;
  loserId: string;
  survivorClaimed: boolean;
  loserClaimed: boolean;
}): OwnerMergeClaimCheck {
  if (args.survivorId === args.loserId) {
    return { ok: false, reason: 'same_owner' };
  }
  if (args.survivorClaimed && args.loserClaimed) {
    return { ok: false, reason: 'both_claimed' };
  }
  return {
    ok: true,
    moveClaimFromLoser: args.loserClaimed && !args.survivorClaimed,
  };
}
