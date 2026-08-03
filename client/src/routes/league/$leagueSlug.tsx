import { useState } from 'react';
import { Link, Outlet, createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { ClaimModal } from '@/components/archive/claim-modal';
import { LeagueChrome } from '@/components/archive/league-chrome';
import { isClaimSkippedForSession } from '@/lib/claim-skip';
import { api } from '../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug')({
  component: LeagueLayout,
});

function LeagueLayout() {
  const { leagueSlug } = Route.useParams();
  const data = useQuery(api.leagues.getBySlug, { slug: leagueSlug });
  const claimState = useQuery(api.claims.getClaimPromptState, { slug: leagueSlug });
  const [skipped, setSkipped] = useState(() => isClaimSkippedForSession(leagueSlug));

  if (data === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-league-bg text-league-muted">
        <T>Loading league…</T>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-hof-paper text-hof-ink">
        <h1 className="font-display text-3xl uppercase">
          <T>League not found</T>
        </h1>
        <Link
          to="/"
          search={{ directory: true }}
          className="font-display text-xs tracking-[0.2em] text-hof-accent uppercase"
        >
          <T>Browse public Leagues</T>
        </Link>
      </div>
    );
  }

  if (data.access === 'gated') {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-league-bg px-6 text-league-fg"
        data-league-palette="wyml"
      >
        <h1 className="font-display-heavy text-4xl uppercase">{data.league.name}</h1>
        <p className="max-w-md text-center font-serif text-lg italic text-league-muted">
          <T>This League is private. Ask a Member for an Invite Link.</T>
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/login"
            search={{ redirect: `/league/${leagueSlug}` }}
            className="border border-league-accent bg-league-accent px-4 py-2 font-display text-xs tracking-[0.2em] text-league-accent-foreground uppercase"
          >
            <T>Sign in</T>
          </Link>
          <p className="font-serif text-sm italic text-league-muted">
            <T>Have an Invite Link? Open it to join.</T>
          </p>
        </div>
      </div>
    );
  }

  const needsClaimPrompt =
    claimState !== undefined &&
    claimState !== null &&
    claimState.isMember &&
    claimState.myClaimOwnerId === null &&
    claimState.unclaimedOwners.length > 0 &&
    !skipped &&
    !isClaimSkippedForSession(leagueSlug);

  const showSettings = Boolean(claimState?.isLeagueAdmin || claimState?.isPlatformAdmin);

  return (
    <LeagueChrome
      leagueSlug={data.league.slug}
      leagueName={data.league.name}
      paletteKey={data.league.paletteKey}
      sleeperSyncLastSuccessAt={data.league.sleeperSync.sleeperSyncLastSuccessAt}
      showSettings={showSettings}
    >
      {needsClaimPrompt && claimState ? (
        <ClaimModal
          open
          leagueSlug={leagueSlug}
          leagueId={data.league._id}
          unclaimedOwners={claimState.unclaimedOwners}
          onClaimed={() => setSkipped(true)}
          onSkip={() => setSkipped(true)}
        />
      ) : null}
      <div className={needsClaimPrompt ? 'pointer-events-none select-none blur-[2px]' : undefined}>
        <Outlet />
      </div>
    </LeagueChrome>
  );
}
