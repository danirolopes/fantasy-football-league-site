import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { TeamLogo } from '@/components/archive/team-logo';
import { WeekCommentThread } from '@/components/archive/week-comment-thread';
import type { Id } from '../../../../convex/_generated/dataModel';

type StandingRow = {
  ownerId: string;
  ownerDisplayName: string;
  teamName: string;
  logoPath: string | null;
  regularSeasonRank: number | null;
  wins: number | null;
  losses: number | null;
  ties: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  finalRank: number | null;
};

function formatRecord(row: StandingRow): string {
  if (row.wins === null || row.losses === null) {
    return '—';
  }
  const ties = row.ties ?? 0;
  return ties > 0 ? `${row.wins}-${row.losses}-${ties}` : `${row.wins}-${row.losses}`;
}

type MatchupWeek = {
  week: number;
  matchups: Array<{
    matchupId: string;
    teamAOwnerName: string;
    teamBOwnerName: string;
    teamAScore: number;
    teamBScore: number;
  }>;
};

export function SeasonChapterView({
  leagueSlug,
  leagueId,
  seasonId,
  year,
  years,
  provider,
  standings,
  switchedLeague = false,
  matchupWeeks = [],
}: {
  leagueSlug: string;
  leagueId?: Id<'leagues'>;
  seasonId?: Id<'seasons'>;
  year: number;
  years: number[];
  provider: 'nfl_fantasy' | 'sleeper';
  standings: StandingRow[];
  switchedLeague?: boolean;
  matchupWeeks?: MatchupWeek[];
}) {
  const champion = standings.find((row) => row.finalRank === 1);
  const providerLabel = provider === 'nfl_fantasy' ? 'NFL Fantasy' : 'Sleeper';

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10">
      <div className="-mx-1 mb-10 flex gap-3 overflow-x-auto px-1 pb-1 font-display text-xs tracking-[0.2em] whitespace-nowrap uppercase text-league-muted">
        {years.map((y) => (
          <Link
            key={y}
            to="/league/$leagueSlug/seasons/$year"
            params={{ leagueSlug, year: String(y) }}
            className={y === year ? 'text-league-accent' : 'hover:text-league-fg'}
          >
            {y}
          </Link>
        ))}
      </div>

      <div className="flex items-start gap-3">
        <div>
          <p className="font-display text-xs tracking-[0.3em] text-league-accent uppercase">
            <T>Season</T>
          </p>
          <h1 className="mt-2 font-display-heavy text-6xl tracking-tight uppercase md:text-7xl">
            {year}
          </h1>
        </div>
        {switchedLeague ? (
          <span
            className="mt-3 inline-flex h-8 w-8 items-center justify-center border border-league-border font-display text-[10px] tracking-wider text-league-muted uppercase"
            title={providerLabel}
            aria-label={providerLabel}
          >
            {provider === 'nfl_fantasy' ? 'NFL' : 'SLP'}
          </span>
        ) : null}
      </div>

      {champion ? (
        <div className="mt-10 border-t border-league-border pt-8">
          <p className="font-display text-sm tracking-[0.2em] text-league-accent uppercase">
            <T>Champion</T>
          </p>
          <Link
            to="/league/$leagueSlug/owners/$ownerId"
            params={{ leagueSlug, ownerId: champion.ownerId }}
            className="mt-2 block font-display text-4xl hover:text-league-accent"
          >
            {champion.ownerDisplayName}
          </Link>
          <p className="font-serif text-xl italic opacity-80">{champion.teamName}</p>
        </div>
      ) : null}

      <p className="mt-10">
        <Link
          to="/league/$leagueSlug/seasons/$year/draft"
          params={{ leagueSlug, year: String(year) }}
          className="font-display text-xs tracking-[0.2em] text-league-accent uppercase hover:text-league-fg"
        >
          <T>Draft</T> →
        </Link>
      </p>

      <h2 className="mt-16 mb-6 font-display text-2xl tracking-wide uppercase">
        <T>Standings</T>
      </h2>
      {standings.length === 0 ? (
        <p className="font-serif italic text-league-muted">
          <T>No standings for this Season.</T>
        </p>
      ) : (
        <ol className="space-y-3">
          {standings.map((row) => (
            <li
              key={row.ownerId}
              className="flex items-center gap-4 border-b border-league-border/60 py-3"
            >
              <span className="w-8 font-display text-2xl text-league-accent">
                {row.finalRank ?? row.regularSeasonRank ?? '—'}
              </span>
              <TeamLogo name={row.teamName} logoPath={row.logoPath} className="h-10 w-10" />
              <div className="min-w-0 flex-1">
                <Link
                  to="/league/$leagueSlug/owners/$ownerId"
                  params={{ leagueSlug, ownerId: row.ownerId }}
                  className="truncate font-display text-lg hover:text-league-accent"
                >
                  {row.ownerDisplayName}
                </Link>
                <p className="truncate text-sm text-league-muted">{row.teamName}</p>
              </div>
              <div className="text-right text-sm">
                <p className="font-mono">{formatRecord(row)}</p>
                <p className="text-league-muted">
                  {row.pointsFor !== null ? row.pointsFor.toFixed(1) : '—'} <T>PF</T>
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}

      {matchupWeeks && matchupWeeks.length > 0 ? (
        <section className="mt-16">
          <h2 className="mb-6 font-display text-2xl tracking-wide uppercase">
            <T>Matchups</T>
          </h2>
          <div className="space-y-8">
            {matchupWeeks.map((weekBlock) => (
              <div key={weekBlock.week}>
                <h3 className="mb-3 font-display text-xs tracking-[0.2em] text-league-muted uppercase">
                  <T>Week</T> {weekBlock.week}
                </h3>
                <ul className="space-y-2">
                  {weekBlock.matchups.map((m) => (
                    <li key={m.matchupId}>
                      <Link
                        to="/league/$leagueSlug/seasons/$year/matchups/$matchupId"
                        params={{
                          leagueSlug,
                          year: String(year),
                          matchupId: m.matchupId,
                        }}
                        className="flex flex-wrap items-baseline justify-between gap-2 border border-league-border/70 px-3 py-2 hover:border-league-accent"
                      >
                        <span className="font-display">
                          {m.teamAOwnerName} <span className="text-league-muted">vs</span>{' '}
                          {m.teamBOwnerName}
                        </span>
                        <span className="font-mono text-sm text-league-muted">
                          {m.teamAScore} – {m.teamBScore}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {leagueId && seasonId ? (
                  <WeekCommentThread
                    leagueSlug={leagueSlug}
                    leagueId={leagueId}
                    seasonId={seasonId}
                    week={weekBlock.week}
                  />
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <p className="mt-12">
        <Link
          to="/league/$leagueSlug/seasons"
          params={{ leagueSlug }}
          className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
        >
          ← <T>All seasons</T>
        </Link>
      </p>
    </div>
  );
}
