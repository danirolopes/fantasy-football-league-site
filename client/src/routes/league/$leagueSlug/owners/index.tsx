import { Link, createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { toast } from 'sonner';
import { TeamLogo } from '@/components/archive/team-logo';
import { Button } from '@/components/ui/button';
import { api } from '../../../../../../convex/_generated/api';
import type { Id } from '../../../../../../convex/_generated/dataModel';

export const Route = createFileRoute('/league/$leagueSlug/owners/')({
  component: OwnersIndexPage,
});

function OwnersIndexPage() {
  const { leagueSlug } = Route.useParams();
  const data = useQuery(api.leagues.listLeagueOwners, { slug: leagueSlug });
  const leagueMeta = useQuery(api.leagues.getBySlug, { slug: leagueSlug });
  const claimState = useQuery(api.claims.getClaimPromptState, { slug: leagueSlug });
  const claimOwner = useMutation(api.claims.claimOwner);
  const clearMyClaim = useMutation(api.claims.clearMyClaim);
  const removeClaim = useMutation(api.claims.removeClaim);

  if (data === undefined || claimState === undefined || leagueMeta === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading owners…</T>
      </div>
    );
  }

  if (
    data === null ||
    data.access === 'gated' ||
    leagueMeta === null ||
    leagueMeta.access === 'gated'
  ) {
    return (
      <div className="px-6 py-20 font-serif italic text-league-muted">
        <T>This archive is unavailable.</T>
      </div>
    );
  }

  const leagueId = leagueMeta.league._id;
  const myClaim = claimState?.myClaimOwnerId ?? null;
  const claimedSet = new Set((claimState?.claimedOwnerIds ?? []).map(String));
  const isAdmin = Boolean(claimState?.isLeagueAdmin || claimState?.isPlatformAdmin);

  return (
    <div className="mx-auto max-w-5xl px-6 py-16 md:px-10">
      <h1 className="font-display-heavy text-5xl tracking-tight uppercase">
        <T>Owners</T>
      </h1>
      <p className="mt-3 font-serif text-xl italic text-league-muted">
        <T>Claim an Owner to highlight your career. Optional — you can comment either way.</T>
      </p>
      {isAdmin ? (
        <p className="mt-2 font-serif text-sm italic text-league-muted">
          <Link
            to="/league/$leagueSlug/settings"
            params={{ leagueSlug }}
            className="text-league-accent underline-offset-2 hover:underline"
          >
            <T>Merge duplicate Owners in Settings</T>
          </Link>
        </p>
      ) : null}
      {myClaim && claimState?.isMember ? (
        <Button
          className="mt-4"
          variant="outline"
          onClick={() => {
            void clearMyClaim({ leagueId }).catch((error: unknown) => {
              toast.error(error instanceof Error ? error.message : 'Could not clear Claim');
            });
          }}
        >
          <T>Clear my Claim</T>
        </Button>
      ) : null}
      {data.owners.length === 0 ? (
        <div className="mt-12 space-y-3">
          <p className="font-serif italic text-league-muted">
            <T>No Owners yet.</T>
          </p>
          <Link
            to="/league/$leagueSlug"
            params={{ leagueSlug }}
            className="inline-block font-display text-xs tracking-[0.2em] text-league-accent uppercase"
          >
            <T>Back to League home</T>
          </Link>
        </div>
      ) : (
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {data.owners.map((owner) => {
            const isMine = myClaim === owner.ownerId;
            const isClaimed = claimedSet.has(owner.ownerId);
            return (
              <li key={owner.ownerId} className="flex flex-col gap-2">
                <Link
                  to="/league/$leagueSlug/owners/$ownerId"
                  params={{ leagueSlug, ownerId: owner.ownerId }}
                  className={
                    isMine
                      ? 'flex flex-col gap-3 border-2 border-league-accent bg-league-accent/10 p-4'
                      : 'flex flex-col gap-3 border border-league-border bg-league-surface/60 p-4'
                  }
                  data-mine={isMine ? 'true' : 'false'}
                >
                  <TeamLogo name={owner.teamName} logoPath={owner.logoPath} />
                  <p className="font-display text-lg">{owner.displayName}</p>
                  <p className="text-sm text-league-muted">{owner.teamName}</p>
                  <p className="text-xs text-league-muted">
                    {owner.seasonsPlayed} <T>seasons</T>
                  </p>
                  {isMine ? (
                    <p className="font-display text-xs tracking-widest text-league-accent uppercase">
                      <T>Mine</T>
                    </p>
                  ) : null}
                </Link>
                {claimState?.isMember && !myClaim && !isClaimed ? (
                  <button
                    type="button"
                    className="font-display text-[10px] tracking-widest text-league-accent uppercase"
                    onClick={() => {
                      void claimOwner({
                        leagueId,
                        ownerId: owner.ownerId as Id<'owners'>,
                      }).catch((error: unknown) => {
                        toast.error(error instanceof Error ? error.message : 'Could not claim');
                      });
                    }}
                  >
                    <T>Claim</T>
                  </button>
                ) : null}
                {isAdmin && isClaimed && !isMine ? (
                  <button
                    type="button"
                    className="font-display text-[10px] tracking-widest text-league-muted uppercase hover:text-league-fg"
                    onClick={() => {
                      void removeClaim({
                        leagueId,
                        ownerId: owner.ownerId as Id<'owners'>,
                      }).catch((error: unknown) => {
                        toast.error(
                          error instanceof Error ? error.message : 'Could not remove Claim'
                        );
                      });
                    }}
                  >
                    <T>Remove Claim</T>
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
