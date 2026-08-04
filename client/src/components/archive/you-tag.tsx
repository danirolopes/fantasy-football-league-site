import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { api } from '../../../../convex/_generated/api';

export function YouTag({ className }: { className?: string }) {
  return (
    <span
      className={
        className ?? 'ml-2 align-middle text-xs tracking-widest text-league-accent uppercase'
      }
    >
      <T>YOU</T>
    </span>
  );
}

export function useMyClaimOwnerId(leagueSlug: string): string | null {
  const claimState = useQuery(api.claims.getClaimPromptState, { slug: leagueSlug });
  return claimState?.myClaimOwnerId ?? null;
}

export function isMyClaimedOwner(
  myClaimOwnerId: string | null | undefined,
  ownerId: string
): boolean {
  return myClaimOwnerId === ownerId;
}
