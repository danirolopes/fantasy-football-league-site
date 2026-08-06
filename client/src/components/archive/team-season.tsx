import { Link } from '@tanstack/react-router';
import { T, useLocale } from 'gt-react';
import type { ReactNode } from 'react';
import { LuckValue } from '@/components/archive/luck-value';
import { TeamLogo } from '@/components/archive/team-logo';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import {
  formatAggregatedPoints,
  formatOrdinal,
  formatRecord,
  formatWinPct,
} from '@/lib/analytics-search';

type TeamMatchupRow = {
  matchupId: string;
  week: number;
  phase: 'regular' | 'playoff';
  opponentOwnerId: string;
  opponentOwnerName: string;
  opponentTeamName: string;
  teamScore: number;
  opponentScore: number;
  result: 'win' | 'loss' | 'tie' | 'incomplete';
};

type TeamDraftPick = {
  pickOverall: number;
  round: number;
  pickInRound: number;
  playerName: string;
  playerPosition: string;
};

export function TeamSeasonView({
  leagueSlug,
  year,
  ownerYears,
  ownerId,
  ownerSlug,
  ownerDisplayName,
  teamName,
  logoPath,
  provider,
  isComplete,
  switchedLeague,
  wins,
  losses,
  ties,
  winPct,
  regularSeasonRank,
  finalRank,
  pointsFor,
  pointsAgainst,
  luck,
  expectedWins,
  placementPoints,
  matchups,
  draftPicks,
}: {
  leagueSlug: string;
  year: number;
  ownerYears: number[];
  ownerId: string;
  ownerSlug: string;
  ownerDisplayName: string;
  teamName: string;
  logoPath: string | null;
  provider: 'nfl_fantasy' | 'sleeper' | 'espn';
  isComplete: boolean;
  switchedLeague: boolean;
  wins: number;
  losses: number;
  ties: number;
  winPct: number | null;
  regularSeasonRank: number | null;
  finalRank: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  luck: number;
  expectedWins: number;
  placementPoints: number | null;
  matchups: TeamMatchupRow[];
  draftPicks: TeamDraftPick[];
}) {
  const locale = useLocale();
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);
  const providerLabel =
    provider === 'nfl_fantasy' ? 'NFL Fantasy' : provider === 'sleeper' ? 'Sleeper' : 'ESPN';
  const providerChip =
    provider === 'nfl_fantasy' ? 'NFL' : provider === 'sleeper' ? 'Sleeper' : 'ESPN';
  const record = formatRecord(wins, losses, ties);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10">
      <div className="-mx-1 mb-10 flex gap-3 overflow-x-auto px-1 pb-1 font-display text-xs tracking-[0.2em] whitespace-nowrap uppercase text-league-muted">
        {ownerYears.map((y) => (
          <Link
            key={y}
            to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
            params={{ leagueSlug, year: String(y), ownerSlug }}
            className={y === year ? 'text-league-accent' : 'hover:text-league-fg'}
          >
            {y}
          </Link>
        ))}
      </div>

      <Link
        to="/league/$leagueSlug/seasons/$year"
        params={{ leagueSlug, year: String(year) }}
        className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
      >
        ← <T>Season</T> {year}
      </Link>

      <div className="mt-8 flex items-start gap-4">
        <TeamLogo name={teamName} logoPath={logoPath} className="h-16 w-16 shrink-0" />
        <div className="min-w-0">
          <p className="font-display text-xs tracking-[0.3em] text-league-accent uppercase">
            <T>Team</T>
            {switchedLeague ? (
              <span
                className="ml-3 inline-flex h-5 items-center border border-league-border px-1.5 font-display text-[10px] tracking-wider text-league-muted uppercase"
                title={providerLabel}
              >
                {providerChip}
              </span>
            ) : null}
          </p>
          <h1 className="mt-2 break-words font-display-heavy text-3xl tracking-tight uppercase md:text-4xl">
            <Link
              to="/league/$leagueSlug/owners/$ownerSlug"
              params={{ leagueSlug, ownerSlug }}
              className="hover:text-league-accent"
            >
              {teamName}
            </Link>
          </h1>
          <p className="mt-3 font-serif text-xl italic text-league-muted">
            {ownerDisplayName}
            {isMyClaimedOwner(myClaimOwnerId, ownerId) ? <YouTag /> : null}
            <span className="text-league-muted"> · {year}</span>
          </p>
        </div>
      </div>

      <dl className="mt-12 grid grid-cols-2 gap-6 border-t border-league-border pt-8 md:grid-cols-4">
        <Stat label={<T>Record</T>} value={record} />
        <Stat label={<T>Win%</T>} value={winPct !== null ? formatWinPct(winPct) : '—'} />
        <Stat
          label={<T>RS rank</T>}
          value={regularSeasonRank !== null ? String(regularSeasonRank) : '—'}
        />
        <Stat
          label={<T>Final</T>}
          value={
            isComplete && finalRank !== null ? (
              <>
                {formatOrdinal(finalRank, locale)} <T>Place</T>
              </>
            ) : (
              '—'
            )
          }
        />
        <Stat
          label={<T>PF</T>}
          value={pointsFor !== null ? formatAggregatedPoints(pointsFor, locale) : '—'}
        />
        <Stat
          label={<T>PA</T>}
          value={pointsAgainst !== null ? formatAggregatedPoints(pointsAgainst, locale) : '—'}
        />
        <Stat
          label={<T>Luck</T>}
          value={<LuckValue luck={luck} expectedWins={expectedWins} stacked />}
        />
        <Stat
          label={<T>Placement pts</T>}
          value={placementPoints !== null ? String(placementPoints) : '—'}
        />
      </dl>

      <section className="mt-16">
        <h2 className="mb-6 font-display text-2xl tracking-wide uppercase">
          <T>Matchups</T>
        </h2>
        {matchups.length === 0 ? (
          <p className="font-serif italic text-league-muted">
            <T>No Matchups for this Team yet.</T>
          </p>
        ) : (
          <ul className="space-y-3">
            {matchups.map((row) => (
              <li key={row.matchupId}>
                <Link
                  to="/league/$leagueSlug/seasons/$year/matchups/$matchupId"
                  params={{
                    leagueSlug,
                    year: String(year),
                    matchupId: row.matchupId,
                  }}
                  className="flex flex-wrap items-baseline justify-between gap-3 border-b border-league-border/60 py-3 hover:text-league-accent"
                >
                  <div className="min-w-0">
                    <p className="font-display text-xs tracking-[0.2em] text-league-muted uppercase">
                      <T>Week</T> {row.week}
                      {row.phase === 'playoff' ? (
                        <span className="ml-2">
                          · <T>Playoff</T>
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 break-words font-display text-lg">
                      vs {row.opponentOwnerName}
                    </p>
                    <p className="break-words font-serif text-sm italic text-league-muted">
                      {row.opponentTeamName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl text-league-accent">
                      {formatScore(row.teamScore)}–{formatScore(row.opponentScore)}
                    </p>
                    <p className="font-display text-xs tracking-[0.15em] text-league-muted uppercase">
                      {resultLabel(row.result)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl tracking-wide uppercase">
            <T>Draft</T>
          </h2>
          <Link
            to="/league/$leagueSlug/seasons/$year/draft"
            params={{ leagueSlug, year: String(year) }}
            className="font-display text-xs tracking-[0.2em] text-league-accent uppercase hover:text-league-fg"
          >
            <T>Full draft</T> →
          </Link>
        </div>
        {draftPicks.length === 0 ? (
          <p className="font-serif italic text-league-muted">
            <T>No draft picks for this Team.</T>
          </p>
        ) : (
          <ol className="space-y-2">
            {draftPicks.map((pick) => (
              <li
                key={pick.pickOverall}
                className="flex items-baseline justify-between gap-3 border-b border-league-border/50 py-2"
              >
                <div className="min-w-0">
                  <span className="mr-2 font-display text-[10px] tracking-wider text-league-muted uppercase">
                    <T>Rd</T> {pick.round}.{pick.pickInRound}
                  </span>
                  <span className="font-display text-sm">{pick.playerName}</span>
                  <span className="ml-2 text-xs text-league-muted">{pick.playerPosition}</span>
                </div>
                <span className="font-mono text-xs text-league-muted">#{pick.pickOverall}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div>
      <dt className="font-display text-xs tracking-[0.2em] text-league-muted uppercase">{label}</dt>
      <dd className="mt-1 font-display text-2xl">{value}</dd>
    </div>
  );
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(2);
}

function resultLabel(result: 'win' | 'loss' | 'tie' | 'incomplete'): ReactNode {
  switch (result) {
    case 'win':
      return <T>Win</T>;
    case 'loss':
      return <T>Loss</T>;
    case 'tie':
      return <T>Tie</T>;
    case 'incomplete':
      return <T>Incomplete</T>;
    default: {
      const _exhaustive: never = result;
      return _exhaustive;
    }
  }
}
