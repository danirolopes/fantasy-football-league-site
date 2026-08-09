import { useEffect } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useConvexAuth, useQuery } from 'convex/react';
import { T } from 'gt-react';
import { LandingPage } from '@/components/landing/landing-page';
import { getLastVisitedLeagueSlug } from '@/lib/last-visited-league';
import { leagueUrl } from '@/lib/league-urls';
import { usesLeagueHosts } from '@/lib/league-host';
import { api } from '../../../convex/_generated/api';

export const Route = createFileRoute('/')({
  component: HomePage,
});

function HomePage() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const navigate = useNavigate();
  const myLeagues = useQuery(api.leagues.listMyLeagues, isAuthenticated ? {} : 'skip');

  useEffect(() => {
    if (isLoading || !isAuthenticated) {
      return;
    }
    if (myLeagues === undefined || myLeagues.length === 0) {
      return;
    }
    const last = getLastVisitedLeagueSlug();
    const target =
      (last && myLeagues.find((league) => league.slug === last)?.slug) ?? myLeagues[0]?.slug;
    if (!target) {
      return;
    }
    if (usesLeagueHosts()) {
      window.location.assign(leagueUrl(target));
      return;
    }
    void navigate({ to: '/league/$leagueSlug', params: { leagueSlug: target } });
  }, [isLoading, isAuthenticated, myLeagues, navigate]);

  const waitingRedirect = isAuthenticated && myLeagues !== undefined && myLeagues.length > 0;

  if (waitingRedirect) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p className="font-serif italic text-muted-foreground">
          <T>Opening your League…</T>
        </p>
      </div>
    );
  }

  return <LandingPage />;
}
