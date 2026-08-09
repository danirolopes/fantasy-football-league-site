import { useState } from 'react';
import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { ClaimModal } from '@/components/archive/claim-modal';
import { LeagueChrome } from '@/components/archive/league-chrome';
import { ApexPathLink } from '@/components/league-links';
import { isClaimSkippedForSession } from '@/lib/claim-skip';
import { isFantasyHofApexHost } from '@/lib/league-host';
import { leagueUrl, loginUrl, publicPathFromInternalLeaguePath } from '@/lib/league-urls';
import {
  buildLeagueDescription,
  buildOgImagePath,
  getDefaultOgImagePath,
  usePageMeta,
} from '@/lib/page-meta';
import { api } from '../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug')({
  beforeLoad: ({ location, params }) => {
    if (!isFantasyHofApexHost()) {
      return;
    }
    const rest = publicPathFromInternalLeaguePath(location.pathname, params.leagueSlug) ?? '/';
    const href = `${leagueUrl(params.leagueSlug, rest)}${location.searchStr}${location.hash}`;
    throw redirect({ href });
  },
  component: LeagueLayout,
});

function LeagueLayout() {
  const { leagueSlug } = Route.useParams();
  const data = useQuery(api.leagues.getBySlug, { slug: leagueSlug });
  const claimState = useQuery(api.claims.getClaimPromptState, { slug: leagueSlug });
  const [skipped, setSkipped] = useState(() => isClaimSkippedForSession(leagueSlug));

  const leagueName = data === null ? undefined : data === undefined ? undefined : data.league.name;
  usePageMeta({
    title: leagueName,
    description: leagueName ? buildLeagueDescription(leagueName) : undefined,
    image: leagueName ? buildOgImagePath(leagueName) : getDefaultOgImagePath(),
    path: leagueUrl(leagueSlug),
  });

  if (data === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-league-bg text-league-muted">
        <T>Loading league…</T>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-foreground">
        <h1 className="font-display text-3xl uppercase">
          <T>League not found</T>
        </h1>
        <ApexPathLink
          path="/leagues"
          className="font-display text-xs tracking-[0.2em] text-brand uppercase"
        >
          <T>Browse public Leagues</T>
        </ApexPathLink>
      </div>
    );
  }

  if (data.access === 'gated') {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-foreground"
        data-league-palette="wyml"
      >
        <h1 className="font-display-heavy text-4xl uppercase">{data.league.name}</h1>
        <p className="max-w-md text-center font-serif text-lg italic text-muted-foreground">
          <T>
            This League is private. Sign in if you already belong, or open an Invite Link from a
            Member to join.
          </T>
        </p>
        <div className="mt-2 flex flex-col items-center gap-4">
          <a
            href={loginUrl(leagueUrl(leagueSlug))}
            className="border border-primary bg-primary px-4 py-2 font-display text-xs tracking-[0.2em] text-primary-foreground uppercase active:scale-[0.96]"
          >
            <T>Sign in</T>
          </a>
          <ApexPathLink
            path="/leagues"
            className="font-display text-xs tracking-[0.2em] text-muted-foreground uppercase hover:text-brand"
          >
            <T>Browse public Leagues</T>
          </ApexPathLink>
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
