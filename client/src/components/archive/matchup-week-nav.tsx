import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { cn } from '@/lib/utils';

export type MatchupNavItem = {
  matchupId: string;
  teamAOwnerName: string;
  teamBOwnerName: string;
};

export type MatchupNavWeek = {
  week: number;
  matchups: MatchupNavItem[];
};

export function MatchupWeekNav({
  leagueSlug,
  year,
  weeks,
  currentWeek,
  currentMatchupId,
}: {
  leagueSlug: string;
  year: number;
  weeks: MatchupNavWeek[];
  currentWeek: number;
  currentMatchupId: string;
}) {
  const weekBlock = weeks.find((w) => w.week === currentWeek);
  const weekMatchups = weekBlock?.matchups ?? [];

  if (weeks.length === 0) {
    return null;
  }

  return (
    <div className="mt-8 space-y-4">
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div
          role="tablist"
          aria-label="Weeks"
          className="inline-flex h-auto w-max min-w-full justify-start gap-1 rounded-lg bg-league-surface/60 p-1"
        >
          {weeks.map((weekBlockItem) => {
            const firstMatchup = weekBlockItem.matchups[0];
            if (!firstMatchup) {
              return null;
            }
            const isActive = weekBlockItem.week === currentWeek;
            return (
              <Link
                key={weekBlockItem.week}
                role="tab"
                aria-selected={isActive}
                to="/league/$leagueSlug/seasons/$year/matchups/$matchupId"
                params={{
                  leagueSlug,
                  year: String(year),
                  matchupId: isActive ? currentMatchupId : firstMatchup.matchupId,
                }}
                className={cn(
                  'inline-flex items-center justify-center rounded-md px-3 py-1.5 font-display text-xs tracking-[0.15em] uppercase transition-colors',
                  isActive
                    ? 'bg-league-surface text-league-accent'
                    : 'text-league-muted hover:text-league-fg'
                )}
              >
                <T>Week</T> {weekBlockItem.week}
              </Link>
            );
          })}
        </div>
      </div>

      {weekMatchups.length > 1 ? (
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <div role="list" aria-label="Matchups this week" className="flex w-max min-w-full gap-2">
            {weekMatchups.map((m) => {
              const isActive = m.matchupId === currentMatchupId;
              return (
                <Link
                  key={m.matchupId}
                  role="listitem"
                  to="/league/$leagueSlug/seasons/$year/matchups/$matchupId"
                  params={{
                    leagueSlug,
                    year: String(year),
                    matchupId: m.matchupId,
                  }}
                  className={cn(
                    'inline-flex max-w-[14rem] shrink-0 items-center truncate rounded-md border px-3 py-2 font-display text-xs tracking-wide transition-colors',
                    isActive
                      ? 'border-league-accent/50 bg-league-surface text-league-accent'
                      : 'border-league-border/70 text-league-muted hover:border-league-accent/40 hover:text-league-fg'
                  )}
                >
                  <span className="truncate">
                    {m.teamAOwnerName}{' '}
                    <span className="text-league-muted">
                      <T>vs</T>
                    </span>{' '}
                    {m.teamBOwnerName}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
