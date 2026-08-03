import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { DraftBoardView } from '@/components/archive/draft-board';
import { api } from '../../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/seasons/$year/draft')({
  component: SeasonDraftPage,
});

function SeasonDraftPage() {
  const { leagueSlug, year: yearParam } = Route.useParams();
  const year = Number(yearParam);
  const data = useQuery(
    api.leagues.listSeasonDraftPicks,
    Number.isFinite(year) ? { slug: leagueSlug, year } : 'skip'
  );

  if (data === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading draft…</T>
      </div>
    );
  }

  if (data === null || data.access === 'gated') {
    return (
      <div className="px-6 py-20">
        <T>Draft not found</T>
      </div>
    );
  }

  return <DraftBoardView leagueSlug={leagueSlug} year={data.year} picks={data.picks} />;
}
