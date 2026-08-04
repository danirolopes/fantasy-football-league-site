import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { TeamLogo } from '@/components/archive/team-logo';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import { cn } from '@/lib/utils';

type DraftPickRow = {
  pickOverall: number;
  round: number;
  pickInRound: number;
  playerName: string;
  playerPosition: string;
  teamName: string;
  logoPath: string | null;
  ownerId: string;
  ownerSlug: string;
  ownerDisplayName: string;
};

type DraftColumn = {
  key: string;
  ownerId: string;
  ownerSlug: string;
  ownerDisplayName: string;
  teamName: string;
  logoPath: string | null;
};

type ViewMode = 'board' | 'picks';

function columnKey(pick: Pick<DraftPickRow, 'ownerId' | 'teamName'>): string {
  return `${pick.ownerId}|${pick.teamName}`;
}

function deriveColumns(picks: DraftPickRow[]): DraftColumn[] {
  const roundOne = picks
    .filter((pick) => pick.round === 1)
    .toSorted((a, b) => a.pickInRound - b.pickInRound);

  const source = roundOne.length > 0 ? roundOne : picks;
  const columns: DraftColumn[] = [];
  const seen = new Set<string>();

  for (const pick of source) {
    const key = columnKey(pick);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    columns.push({
      key,
      ownerId: pick.ownerId,
      ownerSlug: pick.ownerSlug,
      ownerDisplayName: pick.ownerDisplayName,
      teamName: pick.teamName,
      logoPath: pick.logoPath,
    });
  }

  return columns;
}

function buildPickLookup(picks: DraftPickRow[]): Map<string, DraftPickRow> {
  const lookup = new Map<string, DraftPickRow>();
  for (const pick of picks) {
    lookup.set(`${columnKey(pick)}:${pick.round}`, pick);
  }
  return lookup;
}

function positionCellClass(position: string): string {
  const normalized = position.trim().toUpperCase();
  switch (normalized) {
    case 'QB':
      return 'border-l-rose-500/70 bg-rose-500/10';
    case 'RB':
      return 'border-l-emerald-500/70 bg-emerald-500/10';
    case 'WR':
      return 'border-l-sky-500/70 bg-sky-500/10';
    case 'TE':
      return 'border-l-amber-500/70 bg-amber-500/10';
    case 'K':
      return 'border-l-fuchsia-500/70 bg-fuchsia-500/10';
    case 'DEF':
    case 'DST':
    case 'D/ST':
      return 'border-l-yellow-500/70 bg-yellow-500/10';
    case 'FLEX':
    case 'W/R/T':
    case 'WR/RB/TE':
      return 'border-l-teal-500/70 bg-teal-500/10';
    case 'BN':
    case 'BENCH':
      return 'border-l-league-muted/50 bg-league-surface/60';
    default:
      return 'border-l-league-border bg-league-surface/80';
  }
}

function DraftBoardGrid({
  leagueSlug,
  columns,
  rounds,
  lookup,
  myClaimOwnerId,
}: {
  leagueSlug: string;
  columns: DraftColumn[];
  rounds: number[];
  lookup: Map<string, DraftPickRow>;
  myClaimOwnerId: string | null;
}) {
  return (
    <div className="mt-8 overflow-auto rounded-sm border border-league-border/70">
      <div
        className="inline-grid min-w-full"
        style={{
          gridTemplateColumns: `2.5rem repeat(${columns.length}, minmax(7.5rem, 1fr))`,
        }}
      >
        <div className="sticky top-0 left-0 z-30 border-b border-r border-league-border/70 bg-league-bg" />
        {columns.map((column) => (
          <div
            key={column.key}
            className="sticky top-0 z-20 flex min-w-[7.5rem] flex-col items-center gap-1.5 border-b border-r border-league-border/70 bg-league-bg px-2 py-3 text-center last:border-r-0"
          >
            <TeamLogo
              name={column.teamName}
              logoPath={column.logoPath}
              className="h-9 w-9 shrink-0"
            />
            <Link
              to="/league/$leagueSlug/owners/$ownerSlug"
              params={{ leagueSlug, ownerSlug: column.ownerSlug }}
              className="max-w-full truncate font-display text-xs tracking-wide uppercase hover:text-league-accent"
            >
              {column.ownerDisplayName}
              {isMyClaimedOwner(myClaimOwnerId, column.ownerId) ? (
                <YouTag className="ml-1 align-middle text-[10px] tracking-widest text-league-accent uppercase" />
              ) : null}
            </Link>
            <p className="max-w-full truncate text-[10px] text-league-muted">{column.teamName}</p>
          </div>
        ))}

        {rounds.map((round) => (
          <div key={round} className="contents">
            <div className="sticky left-0 z-10 flex items-center justify-center border-b border-r border-league-border/70 bg-league-bg font-display text-sm text-league-accent">
              {round}
            </div>
            {columns.map((column) => {
              const pick = lookup.get(`${column.key}:${round}`);
              if (!pick) {
                return (
                  <div
                    key={`${column.key}-${round}`}
                    className="min-h-[4.5rem] border-b border-r border-league-border/40 bg-league-bg/40 last:border-r-0"
                  />
                );
              }
              return (
                <div
                  key={`${column.key}-${round}`}
                  className={cn(
                    'flex min-h-[4.5rem] min-w-[7.5rem] flex-col justify-between border-b border-r border-l-2 border-league-border/40 px-2 py-1.5 last:border-r-0',
                    positionCellClass(pick.playerPosition)
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm leading-tight">{pick.playerName}</p>
                    <p className="mt-0.5 font-display text-[10px] tracking-wider text-league-muted uppercase">
                      {pick.playerPosition}
                    </p>
                  </div>
                  <p className="font-mono text-[10px] text-league-muted">#{pick.pickOverall}</p>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function DraftPicksList({
  leagueSlug,
  picks,
  myClaimOwnerId,
}: {
  leagueSlug: string;
  picks: DraftPickRow[];
  myClaimOwnerId: string | null;
}) {
  return (
    <ol className="mt-8 space-y-0">
      {picks.map((pick) => (
        <li
          key={`${pick.pickOverall}-${pick.playerName}`}
          className="flex items-center gap-4 border-b border-league-border/60 py-3"
        >
          <span className="w-10 shrink-0 font-display text-xl text-league-accent">
            {pick.pickOverall}
          </span>
          <TeamLogo name={pick.teamName} logoPath={pick.logoPath} className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg">{pick.playerName}</p>
            <p className="truncate text-sm text-league-muted">
              <span className="font-display tracking-wider uppercase">{pick.playerPosition}</span>
              {' · '}
              <T>Round</T> {pick.round}.{pick.pickInRound}
            </p>
          </div>
          <div className="min-w-0 text-right">
            <Link
              to="/league/$leagueSlug/owners/$ownerSlug"
              params={{ leagueSlug, ownerSlug: pick.ownerSlug }}
              className="block truncate font-display text-sm hover:text-league-accent"
            >
              {pick.ownerDisplayName}
              {isMyClaimedOwner(myClaimOwnerId, pick.ownerId) ? <YouTag /> : null}
            </Link>
            <p className="truncate text-xs text-league-muted">{pick.teamName}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function DraftBoardView({
  leagueSlug,
  year,
  picks,
}: {
  leagueSlug: string;
  year: number;
  picks: DraftPickRow[];
}) {
  const [view, setView] = useState<ViewMode>('board');
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);
  const columns = deriveColumns(picks);
  const lookup = buildPickLookup(picks);
  const maxRound = picks.reduce((max, pick) => Math.max(max, pick.round), 0);
  const rounds = Array.from({ length: maxRound }, (_, index) => index + 1);

  return (
    <div className="px-4 py-12 md:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/league/$leagueSlug/seasons/$year"
          params={{ leagueSlug, year: String(year) }}
          className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
        >
          ← <T>Season</T> {year}
        </Link>

        <p className="mt-8 font-display text-xs tracking-[0.3em] text-league-accent uppercase">
          <T>Draft</T>
        </p>
        <h1 className="mt-2 font-display-heavy text-3xl tracking-tight uppercase md:text-6xl">
          {year}
        </h1>
        <p className="mt-3 max-w-xl font-serif text-lg italic text-league-muted">
          <T>Browse-only draft results for this Season.</T>
        </p>
      </div>

      {picks.length === 0 ? (
        <p className="mx-auto mt-16 max-w-3xl font-serif italic text-league-muted">
          <T>No draft picks for this Season.</T>
        </p>
      ) : (
        <>
          <div className="mx-auto mt-8 flex max-w-3xl gap-1 border border-league-border/70 p-1">
            <button
              type="button"
              onClick={() => setView('board')}
              className={cn(
                'flex-1 px-3 py-2 font-display text-xs tracking-[0.2em] uppercase transition-colors',
                view === 'board'
                  ? 'bg-league-accent text-league-accent-foreground'
                  : 'text-league-muted hover:text-league-fg'
              )}
            >
              <T>Board</T>
            </button>
            <button
              type="button"
              onClick={() => setView('picks')}
              className={cn(
                'flex-1 px-3 py-2 font-display text-xs tracking-[0.2em] uppercase transition-colors',
                view === 'picks'
                  ? 'bg-league-accent text-league-accent-foreground'
                  : 'text-league-muted hover:text-league-fg'
              )}
            >
              <T>Picks</T>
            </button>
          </div>

          {view === 'board' ? (
            <DraftBoardGrid
              leagueSlug={leagueSlug}
              columns={columns}
              rounds={rounds}
              lookup={lookup}
              myClaimOwnerId={myClaimOwnerId}
            />
          ) : (
            <div className="mx-auto max-w-3xl">
              <DraftPicksList
                leagueSlug={leagueSlug}
                picks={picks}
                myClaimOwnerId={myClaimOwnerId}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
