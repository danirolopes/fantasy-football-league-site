import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { TeamLogo } from '@/components/archive/team-logo';

type DraftPickRow = {
  pickOverall: number;
  round: number;
  pickInRound: number;
  playerName: string;
  playerPosition: string;
  teamName: string;
  logoPath: string | null;
  ownerId: string;
  ownerDisplayName: string;
};

export function DraftBoardView({
  leagueSlug,
  year,
  picks,
}: {
  leagueSlug: string;
  year: number;
  picks: DraftPickRow[];
}) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10">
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
      <h1 className="mt-2 font-display-heavy text-5xl tracking-tight uppercase md:text-6xl">
        {year}
      </h1>
      <p className="mt-3 max-w-xl font-serif text-lg italic text-league-muted">
        <T>Browse-only draft results for this Season.</T>
      </p>

      {picks.length === 0 ? (
        <p className="mt-16 font-serif italic text-league-muted">
          <T>No draft picks for this Season.</T>
        </p>
      ) : (
        <ol className="mt-16 space-y-0">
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
                  <span className="font-display tracking-wider uppercase">
                    {pick.playerPosition}
                  </span>
                  {' · '}
                  <T>Round</T> {pick.round}.{pick.pickInRound}
                </p>
              </div>
              <div className="min-w-0 text-right">
                <Link
                  to="/league/$leagueSlug/owners/$ownerId"
                  params={{ leagueSlug, ownerId: pick.ownerId }}
                  className="block truncate font-display text-sm hover:text-league-accent"
                >
                  {pick.ownerDisplayName}
                </Link>
                <p className="truncate text-xs text-league-muted">{pick.teamName}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
