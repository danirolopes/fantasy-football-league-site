import { Link } from '@tanstack/react-router';
import { T, useLocale } from 'gt-react';
import { LuckValue } from '@/components/archive/luck-value';
import { ChampionIcon, LastPlaceIcon, RunnerUpIcon } from '@/components/archive/placement-icons';
import { TeamLogo } from '@/components/archive/team-logo';
import { WeekCommentThread } from '@/components/archive/week-comment-thread';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatAggregatedPoints } from '@/lib/analytics-search';
import { cn } from '@/lib/utils';
import type { Id } from '../../../../convex/_generated/dataModel';

type StandingRow = {
  ownerId: string;
  ownerSlug: string;
  ownerDisplayName: string;
  teamName: string;
  logoPath: string | null;
  regularSeasonRank: number | null;
  wins: number | null;
  losses: number | null;
  ties: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  luck: number;
  expectedWins: number;
  finalRank: number | null;
};

function formatRecord(row: StandingRow): string {
  if (row.wins === null || row.losses === null) {
    return '—';
  }
  const ties = row.ties ?? 0;
  return ties > 0 ? `${row.wins}-${row.losses}-${ties}` : `${row.wins}-${row.losses}`;
}

type StandingsMode = 'final' | 'regular';

function rankForMode(row: StandingRow, mode: StandingsMode): number | null {
  switch (mode) {
    case 'final':
      return row.finalRank ?? row.regularSeasonRank;
    case 'regular':
      return row.regularSeasonRank;
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

function sortStandings(rows: StandingRow[], mode: StandingsMode): StandingRow[] {
  return rows.toSorted((a, b) => (rankForMode(a, mode) ?? 999) - (rankForMode(b, mode) ?? 999));
}

function StandingsList({
  leagueSlug,
  year,
  standings,
  mode,
  myClaimOwnerId,
}: {
  leagueSlug: string;
  year: number;
  standings: StandingRow[];
  mode: StandingsMode;
  myClaimOwnerId: string | null;
}) {
  const locale = useLocale();
  const rows = sortStandings(standings, mode);

  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-4 gap-x-3 text-right font-display text-[10px] tracking-[0.15em] text-league-muted uppercase sm:grid-cols-[minmax(0,1fr)_4.75rem_4rem_4rem_6.25rem] sm:gap-x-4">
        <span className="hidden sm:block" />
        <span>
          <T>Record</T>
        </span>
        <span>
          <T>PF</T>
        </span>
        <span>
          <T>PA</T>
        </span>
        <span>
          <T>Luck</T>
        </span>
      </div>
      <ol>
        {rows.map((row) => (
          <li
            key={row.ownerId}
            className="grid grid-cols-1 gap-2 border-b border-league-border/60 py-3 sm:grid-cols-[minmax(0,1fr)_4.75rem_4rem_4rem_6.25rem] sm:items-center sm:gap-x-4"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span className="w-8 font-display text-2xl text-league-accent">
                {rankForMode(row, mode) ?? '—'}
              </span>
              <TeamLogo name={row.teamName} logoPath={row.logoPath} className="h-10 w-10" />
              <div className="min-w-0 flex-1">
                <Link
                  to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
                  params={{ leagueSlug, year: String(year), ownerSlug: row.ownerSlug }}
                  className="truncate font-display text-lg hover:text-league-accent"
                >
                  {row.ownerDisplayName}
                  {isMyClaimedOwner(myClaimOwnerId, row.ownerId) ? <YouTag /> : null}
                </Link>
                <p className="truncate text-sm text-league-muted">{row.teamName}</p>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-x-3 text-right text-sm sm:contents sm:gap-x-4">
              <p className="font-mono tabular-nums">
                <span className="sr-only">
                  <T>Record</T>{' '}
                </span>
                {formatRecord(row)}
              </p>
              <p className="font-mono tabular-nums">
                <span className="sr-only">
                  <T>PF</T>{' '}
                </span>
                {row.pointsFor !== null ? formatAggregatedPoints(row.pointsFor, locale) : '—'}
              </p>
              <p className="font-mono tabular-nums">
                <span className="sr-only">
                  <T>PA</T>{' '}
                </span>
                {row.pointsAgainst !== null
                  ? formatAggregatedPoints(row.pointsAgainst, locale)
                  : '—'}
              </p>
              <div className="flex justify-end">
                <span className="sr-only">
                  <T>Luck</T>{' '}
                </span>
                <LuckValue
                  luck={row.luck}
                  expectedWins={row.expectedWins}
                  stacked
                  className="items-end"
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

type MatchupWeek = {
  week: number;
  matchups: Array<{
    matchupId: string;
    teamAOwnerId: string;
    teamBOwnerId: string;
    teamAOwnerName: string;
    teamBOwnerName: string;
    teamAName: string;
    teamBName: string;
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
  isComplete = true,
  switchedLeague = false,
  matchupWeeks = [],
}: {
  leagueSlug: string;
  leagueId?: Id<'leagues'>;
  seasonId?: Id<'seasons'>;
  year: number;
  years: number[];
  provider: 'nfl_fantasy' | 'sleeper' | 'espn';
  standings: StandingRow[];
  /** False for pre_draft / in-season — no Champion / Runner-up / Last place. */
  isComplete?: boolean;
  switchedLeague?: boolean;
  matchupWeeks?: MatchupWeek[];
}) {
  const champion = isComplete ? standings.find((row) => row.finalRank === 1) : undefined;
  const runnerUp = isComplete ? standings.find((row) => row.finalRank === 2) : undefined;
  const ranked = isComplete
    ? standings.filter((row): row is StandingRow & { finalRank: number } => row.finalRank !== null)
    : [];
  const lastPlace =
    ranked.length > 0
      ? ranked.reduce((worst, row) => (row.finalRank > worst.finalRank ? row : worst))
      : undefined;
  const showLastPlace =
    lastPlace !== undefined &&
    lastPlace.ownerId !== champion?.ownerId &&
    lastPlace.ownerId !== runnerUp?.ownerId;
  const providerLabel =
    provider === 'nfl_fantasy' ? 'NFL Fantasy' : provider === 'sleeper' ? 'Sleeper' : 'ESPN';
  const providerChip =
    provider === 'nfl_fantasy' ? 'NFL' : provider === 'sleeper' ? 'Sleeper' : 'ESPN';
  const hasHighlights = Boolean(champion || runnerUp || showLastPlace);
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);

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
          <h1 className="mt-2 font-display-heavy text-4xl tracking-tight uppercase md:text-7xl">
            {year}
          </h1>
        </div>
        {switchedLeague ? (
          <span
            className="mt-3 inline-flex h-8 items-center justify-center border border-league-border px-2 font-display text-[10px] tracking-wider text-league-muted uppercase"
            title={providerLabel}
            aria-label={providerLabel}
          >
            {providerChip}
          </span>
        ) : null}
      </div>

      {hasHighlights ? (
        <div className="mt-10 border-t border-league-border pt-8">
          {champion ? (
            <div>
              <ChampionIcon className="size-14 text-league-accent" />
              <p className="mt-3 font-display text-sm tracking-[0.2em] text-league-accent uppercase">
                <T>Champion</T>
              </p>
              <Link
                to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
                params={{ leagueSlug, year: String(year), ownerSlug: champion.ownerSlug }}
                className="mt-2 block break-words font-display text-4xl hover:text-league-accent"
              >
                {champion.ownerDisplayName}
                {isMyClaimedOwner(myClaimOwnerId, champion.ownerId) ? <YouTag /> : null}
              </Link>
              <p className="break-words font-serif text-xl italic opacity-80">
                {champion.teamName}
              </p>
            </div>
          ) : null}

          {runnerUp || showLastPlace ? (
            <div
              className={cn(
                'grid gap-8 sm:grid-cols-2',
                champion ? 'mt-10 border-t border-league-border/60 pt-8' : null
              )}
            >
              {runnerUp ? (
                <div className="min-w-0">
                  <RunnerUpIcon className="size-16 text-league-muted" />
                  <p className="mt-3 font-display text-sm tracking-[0.2em] text-league-muted uppercase">
                    <T>Runner-up</T>
                  </p>
                  <Link
                    to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
                    params={{ leagueSlug, year: String(year), ownerSlug: runnerUp.ownerSlug }}
                    className="mt-2 block break-words font-display text-2xl hover:text-league-accent"
                  >
                    {runnerUp.ownerDisplayName}
                    {isMyClaimedOwner(myClaimOwnerId, runnerUp.ownerId) ? <YouTag /> : null}
                  </Link>
                  <p className="break-words font-serif text-lg italic opacity-80">
                    {runnerUp.teamName}
                  </p>
                </div>
              ) : null}
              {showLastPlace && lastPlace ? (
                <div className="min-w-0">
                  <LastPlaceIcon className="size-16 text-league-muted" />
                  <p className="mt-3 font-display text-sm tracking-[0.2em] text-league-muted uppercase">
                    <T>Last place</T>
                  </p>
                  <Link
                    to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
                    params={{ leagueSlug, year: String(year), ownerSlug: lastPlace.ownerSlug }}
                    className="mt-2 block break-words font-display text-2xl hover:text-league-accent"
                  >
                    {lastPlace.ownerDisplayName}
                    {isMyClaimedOwner(myClaimOwnerId, lastPlace.ownerId) ? <YouTag /> : null}
                  </Link>
                  <p className="break-words font-serif text-lg italic opacity-80">
                    {lastPlace.teamName}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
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

      <section className="mt-16">
        <h2 className="mb-6 font-display text-2xl tracking-wide uppercase">
          <T>Standings</T>
        </h2>
        {standings.length === 0 ? (
          <p className="font-serif italic text-league-muted">
            <T>No standings for this Season.</T>
          </p>
        ) : isComplete ? (
          <Tabs defaultValue="final">
            <TabsList className="h-auto gap-1 bg-league-surface/60 p-1">
              <TabsTrigger
                value="final"
                className="font-display text-xs tracking-[0.15em] uppercase data-[state=active]:bg-league-surface data-[state=active]:text-league-accent data-[state=active]:shadow-none"
              >
                <T>Final</T>
              </TabsTrigger>
              <TabsTrigger
                value="regular"
                className="font-display text-xs tracking-[0.15em] uppercase data-[state=active]:bg-league-surface data-[state=active]:text-league-accent data-[state=active]:shadow-none"
              >
                <T>Regular season</T>
              </TabsTrigger>
            </TabsList>
            <TabsContent
              value="final"
              className="mt-6 focus-visible:ring-0 focus-visible:ring-offset-0"
            >
              <StandingsList
                leagueSlug={leagueSlug}
                year={year}
                standings={standings}
                mode="final"
                myClaimOwnerId={myClaimOwnerId}
              />
            </TabsContent>
            <TabsContent
              value="regular"
              className="mt-6 focus-visible:ring-0 focus-visible:ring-offset-0"
            >
              <StandingsList
                leagueSlug={leagueSlug}
                year={year}
                standings={standings}
                mode="regular"
                myClaimOwnerId={myClaimOwnerId}
              />
            </TabsContent>
          </Tabs>
        ) : (
          <StandingsList
            leagueSlug={leagueSlug}
            year={year}
            standings={standings}
            mode="regular"
            myClaimOwnerId={myClaimOwnerId}
          />
        )}
      </section>

      {matchupWeeks && matchupWeeks.length > 0 ? (
        <section className="mt-16">
          <h2 className="mb-6 font-display text-2xl tracking-wide uppercase">
            <T>Matchups</T>
          </h2>
          <Tabs defaultValue={String(matchupWeeks[0]?.week)}>
            <div className="-mx-1 overflow-x-auto px-1 pb-1">
              <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-1 bg-league-surface/60 p-1">
                {matchupWeeks.map((weekBlock) => (
                  <TabsTrigger
                    key={weekBlock.week}
                    value={String(weekBlock.week)}
                    className="font-display text-xs tracking-[0.15em] uppercase data-[state=active]:bg-league-surface data-[state=active]:text-league-accent data-[state=active]:shadow-none"
                  >
                    <T>Week</T> {weekBlock.week}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            {matchupWeeks.map((weekBlock) => (
              <TabsContent
                key={weekBlock.week}
                value={String(weekBlock.week)}
                className="mt-6 focus-visible:ring-0 focus-visible:ring-offset-0"
              >
                <ul className="flex flex-col gap-3">
                  {weekBlock.matchups.map((m) => {
                    const aWins = m.teamAScore > m.teamBScore;
                    const bWins = m.teamBScore > m.teamAScore;
                    return (
                      <li key={m.matchupId}>
                        <Link
                          to="/league/$leagueSlug/seasons/$year/matchups/$matchupId"
                          params={{
                            leagueSlug,
                            year: String(year),
                            matchupId: m.matchupId,
                          }}
                          className="block rounded-xl transition-[border-color,transform] active:scale-[0.99]"
                        >
                          <Card className="border-league-border/70 bg-league-surface/60 shadow-none transition-colors hover:border-league-accent">
                            <CardContent className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 p-4 sm:gap-4 sm:p-5">
                              <div className="min-w-0 text-left">
                                <p
                                  className={cn(
                                    'truncate font-display text-base sm:text-lg',
                                    aWins && 'text-league-accent'
                                  )}
                                >
                                  {m.teamAOwnerName}
                                  {isMyClaimedOwner(myClaimOwnerId, m.teamAOwnerId) ? (
                                    <YouTag />
                                  ) : null}
                                </p>
                                <p className="truncate text-sm text-league-muted">{m.teamAName}</p>
                                <p
                                  className={cn(
                                    'mt-1 font-mono text-xl tabular-nums sm:text-2xl',
                                    aWins ? 'text-league-fg' : 'text-league-muted'
                                  )}
                                >
                                  {m.teamAScore.toFixed(1)}
                                </p>
                              </div>
                              <span className="font-display text-[10px] tracking-[0.2em] text-league-muted uppercase">
                                <T>vs</T>
                              </span>
                              <div className="min-w-0 text-right">
                                <p
                                  className={cn(
                                    'truncate font-display text-base sm:text-lg',
                                    bWins && 'text-league-accent'
                                  )}
                                >
                                  {m.teamBOwnerName}
                                  {isMyClaimedOwner(myClaimOwnerId, m.teamBOwnerId) ? (
                                    <YouTag />
                                  ) : null}
                                </p>
                                <p className="truncate text-sm text-league-muted">{m.teamBName}</p>
                                <p
                                  className={cn(
                                    'mt-1 font-mono text-xl tabular-nums sm:text-2xl',
                                    bWins ? 'text-league-fg' : 'text-league-muted'
                                  )}
                                >
                                  {m.teamBScore.toFixed(1)}
                                </p>
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                {leagueId && seasonId ? (
                  <WeekCommentThread
                    leagueSlug={leagueSlug}
                    leagueId={leagueId}
                    seasonId={seasonId}
                    week={weekBlock.week}
                  />
                ) : null}
              </TabsContent>
            ))}
          </Tabs>
        </section>
      ) : null}

      <p className="mt-12">
        <Link
          to="/league/$leagueSlug"
          params={{ leagueSlug }}
          className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
        >
          ← <T>All seasons</T>
        </Link>
      </p>
    </div>
  );
}
