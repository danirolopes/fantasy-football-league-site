import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { TeamSeasonView } from '@/components/archive/team-season';
import { api } from '../../../../../../../../convex/_generated/api';
import type { Id } from '../../../../../../../../convex/_generated/dataModel';

export const Route = createFileRoute('/league/$leagueSlug/seasons/$year/teams/$ownerId')({
  component: TeamSeasonPage,
});

function TeamSeasonPage() {
  const { leagueSlug, year: yearParam, ownerId } = Route.useParams();
  const year = Number(yearParam);
  const data = useQuery(
    api.leagues.getTeamSeasonDossier,
    Number.isFinite(year) ? { slug: leagueSlug, year, ownerId: ownerId as Id<'owners'> } : 'skip'
  );
  const years = useQuery(api.leagues.listSeasonYears, { slug: leagueSlug });

  if (data === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading team…</T>
      </div>
    );
  }

  if (data === null || data.access === 'gated') {
    return (
      <div className="flex flex-col items-start gap-4 px-6 py-20">
        <p className="font-serif italic text-league-muted">
          <T>Team not found</T>
        </p>
        <Link
          to="/league/$leagueSlug/seasons/$year"
          params={{ leagueSlug, year: String(year) }}
          className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
        >
          <T>Back to Season</T>
        </Link>
      </div>
    );
  }

  const switchedLeague =
    years !== undefined &&
    years !== null &&
    years.access === 'full' &&
    new Set(years.seasons.map((season) => season.provider)).size > 1;

  return (
    <TeamSeasonView
      leagueSlug={leagueSlug}
      year={data.season.year}
      ownerYears={data.ownerYears}
      ownerId={data.owner.ownerId}
      ownerDisplayName={data.owner.displayName}
      teamName={data.team.name}
      logoPath={data.team.logoPath}
      provider={data.season.provider}
      isComplete={data.season.isComplete}
      switchedLeague={switchedLeague}
      wins={data.team.wins}
      losses={data.team.losses}
      ties={data.team.ties}
      winPct={data.team.winPct}
      regularSeasonRank={data.team.regularSeasonRank}
      finalRank={data.team.finalRank}
      pointsFor={data.team.pointsFor}
      pointsAgainst={data.team.pointsAgainst}
      luck={data.team.luck}
      expectedWins={data.team.expectedWins}
      placementPoints={data.team.placementPoints}
      matchups={data.matchups}
      draftPicks={data.draftPicks}
    />
  );
}
