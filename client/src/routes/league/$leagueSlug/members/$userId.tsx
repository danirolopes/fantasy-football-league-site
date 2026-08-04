import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { OwnerLink } from '@/components/archive/analytics-board';
import { api } from '../../../../../../convex/_generated/api';
import type { Id } from '../../../../../../convex/_generated/dataModel';

export const Route = createFileRoute('/league/$leagueSlug/members/$userId')({
  component: MemberProfilePage,
});

function MemberProfilePage() {
  const { leagueSlug, userId } = Route.useParams();
  const profile = useQuery(api.claims.getMemberProfile, {
    slug: leagueSlug,
    userId: userId as Id<'users'>,
  });

  if (profile === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading profile…</T>
      </div>
    );
  }

  if (profile === null) {
    return (
      <div className="px-6 py-20">
        <T>Member not found</T>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-16 md:px-10">
      <Link
        to="/league/$leagueSlug/owners"
        params={{ leagueSlug }}
        className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
      >
        ← <T>Owners</T>
      </Link>

      <div className="mt-10 flex items-start gap-5">
        {profile.image ? (
          <img
            src={profile.image}
            alt=""
            className="h-20 w-20 border border-league-border object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center border border-league-border font-display text-2xl text-league-muted">
            {(profile.name ?? '?').slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="break-words font-display-heavy text-3xl uppercase tracking-tight md:text-4xl">
            {profile.name ?? <T>Member</T>}
          </h1>
          {profile.isLeagueAdmin ? (
            <p className="mt-2 font-display text-xs tracking-[0.2em] text-league-accent uppercase">
              <T>League Admin</T>
            </p>
          ) : null}
        </div>
      </div>

      <section className="mt-12 border-t border-league-border pt-8">
        <h2 className="font-display text-sm tracking-[0.2em] text-league-muted uppercase">
          <T>Claimed Owner</T>
        </h2>
        {profile.claimedOwnerId && profile.claimedOwnerName ? (
          <div className="mt-3 font-display text-3xl">
            {profile.claimedOwnerSlug ? (
              <OwnerLink
                leagueSlug={leagueSlug}
                ownerId={profile.claimedOwnerId}
                ownerSlug={profile.claimedOwnerSlug}
              >
                {profile.claimedOwnerName}
              </OwnerLink>
            ) : (
              profile.claimedOwnerName
            )}
          </div>
        ) : (
          <p className="mt-3 font-serif italic text-league-muted">
            <T>No Claim yet.</T>
          </p>
        )}
      </section>
    </div>
  );
}
