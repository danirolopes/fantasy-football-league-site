import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { MatchupCommentThread } from '@/components/archive/comment-thread';
import { MatchupLineups } from '@/components/archive/matchup-lineups';
import { MatchupWeekNav } from '@/components/archive/matchup-week-nav';
import { ReactionBar } from '@/components/archive/reaction-bar';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import { api } from '../../../../../../../../convex/_generated/api';
import type { Id } from '../../../../../../../../convex/_generated/dataModel';

export const Route = createFileRoute('/league/$leagueSlug/seasons/$year/matchups/$matchupId')({
  component: MatchupDetailPage,
});

function MatchupDetailPage() {
  const { leagueSlug, year: yearParam, matchupId } = Route.useParams();
  const year = Number(yearParam);
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);
  const data = useQuery(
    api.leagues.getMatchupDetail,
    Number.isFinite(year)
      ? { slug: leagueSlug, year, matchupId: matchupId as Id<'matchups'> }
      : 'skip'
  );
  const seasonMatchups = useQuery(
    api.leagues.listSeasonMatchups,
    Number.isFinite(year) ? { slug: leagueSlug, year } : 'skip'
  );

  if (data === undefined) {
    return (
      <div className="px-6 py-20 text-league-muted">
        <T>Loading matchup…</T>
      </div>
    );
  }

  if (data === null || data.access === 'gated') {
    return (
      <div className="flex flex-col items-start gap-4 px-6 py-20">
        <p className="font-serif italic text-league-muted">
          <T>Matchup not found</T>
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

  const { matchup } = data;
  const momentKey = `matchup:${matchup.matchupId}`;
  const teamAIsMine = isMyClaimedOwner(myClaimOwnerId, matchup.teamAOwnerId);
  const teamBIsMine = isMyClaimedOwner(myClaimOwnerId, matchup.teamBOwnerId);
  const navWeeks =
    seasonMatchups && seasonMatchups.access === 'full'
      ? seasonMatchups.weeks.map((week) => ({
          week: week.week,
          matchups: week.matchups.map((m) => ({
            matchupId: m.matchupId,
            teamAOwnerName: m.teamAOwnerName,
            teamBOwnerName: m.teamBOwnerName,
          })),
        }))
      : [];

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10">
      <div className="flex flex-wrap items-center gap-4">
        <Link
          to="/league/$leagueSlug/seasons/$year"
          params={{ leagueSlug, year: String(year) }}
          className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
        >
          ← <T>Season</T> {year}
        </Link>
        <Link
          to="/league/$leagueSlug/seasons/$year/draft"
          params={{ leagueSlug, year: String(year) }}
          className="font-display text-xs tracking-[0.2em] text-league-muted uppercase hover:text-league-accent"
        >
          <T>Draft</T>
        </Link>
      </div>

      <MatchupWeekNav
        leagueSlug={leagueSlug}
        year={year}
        weeks={navWeeks}
        currentWeek={matchup.week}
        currentMatchupId={matchup.matchupId}
      />

      <p className="mt-8 font-display text-xs tracking-[0.3em] text-league-accent uppercase">
        <T>Week</T> {matchup.week}
        {matchup.phase === 'playoff' ? (
          <span className="ml-2 text-league-muted">
            · <T>Playoff</T>
          </span>
        ) : null}
      </p>

      <h1 className="mt-3 break-words font-display-heavy text-3xl tracking-tight uppercase md:text-4xl">
        <Link
          to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
          params={{
            leagueSlug,
            year: String(year),
            ownerSlug: matchup.teamAOwnerSlug,
          }}
          className="hover:text-league-accent"
        >
          {matchup.teamAOwnerName}
          {teamAIsMine ? <YouTag /> : null}
        </Link>{' '}
        <span className="text-league-muted">vs</span>{' '}
        <Link
          to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
          params={{
            leagueSlug,
            year: String(year),
            ownerSlug: matchup.teamBOwnerSlug,
          }}
          className="hover:text-league-accent"
        >
          {matchup.teamBOwnerName}
          {teamBIsMine ? <YouTag /> : null}
        </Link>
      </h1>

      <MatchupLineups
        teamAOwnerName={matchup.teamAOwnerName}
        teamAName={matchup.teamAName}
        teamAScore={matchup.teamAScore}
        teamASlots={data.teamASlots}
        teamAIsMine={teamAIsMine}
        teamBOwnerName={matchup.teamBOwnerName}
        teamBName={matchup.teamBName}
        teamBScore={matchup.teamBScore}
        teamBSlots={data.teamBSlots}
        teamBIsMine={teamBIsMine}
      />

      <div className="mt-8">
        <ReactionBar leagueSlug={leagueSlug} leagueId={data.leagueId} momentKey={momentKey} />
      </div>

      <MatchupCommentThread
        leagueSlug={leagueSlug}
        leagueId={data.leagueId}
        matchupId={matchup.matchupId}
      />
    </div>
  );
}
