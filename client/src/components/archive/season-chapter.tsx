import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { TeamLogo } from '@/components/archive/team-logo';
import { WeekCommentThread } from '@/components/archive/week-comment-thread';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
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
