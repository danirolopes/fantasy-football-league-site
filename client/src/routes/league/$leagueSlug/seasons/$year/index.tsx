import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { ArchiveUnavailable } from '@/components/archive/analytics-board';
import { SeasonChapterView } from '@/components/archive/season-chapter';
import { api } from '../../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/seasons/$year/')({
  component: SeasonYearPage,
});

function SeasonYearPage() {
  const { leagueSlug, year: yearParam } = Route.useParams();
  const year = Number(yearParam);
  const standings = useQuery(
    api.leagues.getSeasonStandings,
    Number.isFinite(year) ? { slug: leagueSlug, year } : 'skip'
  );
  const years = useQuery(api.leagues.listSeasonYears, { slug: leagueSlug });
  const matchups = useQuery(
    api.leagues.listSeasonMatchups,
    Number.isFinite(year) ? { slug: leagueSlug, year } : 'skip'
  );
  const league = useQuery(api.leagues.getBySlug, { slug: leagueSlug });

  if (
    standings === undefined ||
    years === undefined ||
    matchups === undefined ||
    league === undefined
  ) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading season…</T>
      </div>
    );
  }

  if (
    standings === null ||
    standings.access === 'gated' ||
    years === null ||
    years.access === 'gated'
  ) {
    return <ArchiveUnavailable />;
  }

  return (
    <SeasonChapterView
      leagueSlug={leagueSlug}
      leagueId={league?.access === 'full' ? league.league._id : undefined}
      seasonId={matchups && matchups.access === 'full' ? matchups.seasonId : undefined}
      year={standings.season.year}
      years={years.seasons.map((season) => season.year)}
      provider={standings.season.provider}
      isComplete={standings.season.isComplete}
      standings={standings.standings}
      switchedLeague={new Set(years.seasons.map((season) => season.provider)).size > 1}
      matchupWeeks={
        matchups && matchups.access === 'full'
          ? matchups.weeks.map((week) => ({
              week: week.week,
              matchups: week.matchups.map((m) => ({
                matchupId: m.matchupId,
                teamAOwnerId: m.teamAOwnerId,
                teamBOwnerId: m.teamBOwnerId,
                teamAOwnerName: m.teamAOwnerName,
                teamBOwnerName: m.teamBOwnerName,
                teamAName: m.teamAName,
                teamBName: m.teamBName,
                teamAScore: m.teamAScore,
                teamBScore: m.teamBScore,
              })),
            }))
          : []
      }
    />
  );
}
