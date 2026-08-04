import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { LeagueHomeView } from '@/components/archive/league-home';
import { api } from '../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/')({
  component: LeagueHomePage,
});

function LeagueHomePage() {
  const { leagueSlug } = Route.useParams();
  const data = useQuery(api.leagues.getLeagueHome, { slug: leagueSlug });
  const claimState = useQuery(api.claims.getClaimPromptState, { slug: leagueSlug });

  if (data === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading archive…</T>
      </div>
    );
  }

  if (data === null || data.access === 'gated') {
    return (
      <div className="px-6 py-20 font-serif italic text-league-muted">
        <T>This archive is unavailable.</T>
      </div>
    );
  }

  return (
    <LeagueHomeView
      leagueSlug={data.league.slug}
      leagueName={data.league.name}
      leagueMotto={data.league.motto}
      champions={data.champions}
      currentSeasonYear={data.currentSeasonYear}
      ownerWall={data.ownerWall}
      myClaimOwnerId={claimState?.myClaimOwnerId ?? null}
    />
  );
}
