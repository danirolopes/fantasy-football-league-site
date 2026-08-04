import { Link } from '@tanstack/react-router';
import { T, useLocale } from 'gt-react';
import { ProviderFilter } from '@/components/archive/provider-filter';
import { TeamLogo } from '@/components/archive/team-logo';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import { withEraDividers, providerEraLabel } from '@/lib/provider-era';
import {
  formatAggregatedPoints,
  formatLuck,
  formatRecord,
  formatWinPct,
  type AnalyticsProviderFilter,
} from '@/lib/analytics-search';

type CareerSeason = {
  year: number;
  provider: 'nfl_fantasy' | 'sleeper';
  teamName: string;
  logoPath: string | null;
  finalRank: number | null;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  pointsAgainst: number;
  luck: number;
  placementPoints: number;
};

export function OwnerCareerView({
  leagueSlug,
  ownerId,
  displayName,
  career,
  seasons,
  provider,
  switchedLeague,
}: {
  leagueSlug: string;
  ownerId: string;
  displayName: string;
  career: {
    wins: number;
    losses: number;
    ties: number;
    winPct: number;
    pointsFor: number;
    pointsAgainst: number;
    gamesPlayed: number;
    seasonsPlayed: number;
    placementPoints: number;
  };
  seasons: CareerSeason[];
  provider: AnalyticsProviderFilter;
  switchedLeague: boolean;
}) {
  const locale = useLocale();
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);
  const rows = withEraDividers(seasons.map((s) => ({ ...s, year: s.year, provider: s.provider })));

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:px-10">
      <Link
        to="/league/$leagueSlug/owners"
        params={{ leagueSlug }}
        className="font-display text-xs tracking-[0.2em] text-league-accent uppercase"
      >
        ← <T>Owners</T>
      </Link>
      <p className="mt-8 font-display text-xs tracking-[0.3em] text-league-accent uppercase">
        <T>Owner</T>
      </p>
      <h1 className="mt-2 font-display-heavy text-5xl tracking-tight uppercase md:text-6xl">
        {displayName}
        {isMyClaimedOwner(myClaimOwnerId, ownerId) ? <YouTag /> : null}
      </h1>
      <p className="mt-3 font-serif text-xl italic text-league-muted">
        <T>Career chapters across every Season.</T>
      </p>
      <ProviderFilter current={provider} switchedLeague={switchedLeague} />

      <dl className="mt-12 grid grid-cols-2 gap-6 border-t border-league-border pt-8 md:grid-cols-4">
        <Stat label={<T>Record</T>} value={formatRecord(career.wins, career.losses, career.ties)} />
        <Stat label={<T>Win%</T>} value={formatWinPct(career.winPct)} />
        <Stat label={<T>Placement pts</T>} value={String(career.placementPoints)} />
        <Stat label={<T>Seasons</T>} value={String(career.seasonsPlayed)} />
        <Stat label={<T>PF</T>} value={formatAggregatedPoints(career.pointsFor, locale)} />
        <Stat label={<T>PA</T>} value={formatAggregatedPoints(career.pointsAgainst, locale)} />
        <Stat label={<T>Games</T>} value={String(career.gamesPlayed)} />
      </dl>

      <h2 className="mt-16 mb-6 font-display text-2xl tracking-wide uppercase">
        <T>Seasons</T>
      </h2>
      <ul className="space-y-4">
        {rows.map((entry) => {
          if (entry.kind === 'era') {
            return (
              <li key={`era-${entry.provider}`} className="pt-4">
                <p className="font-display text-xs tracking-[0.25em] text-league-muted uppercase">
                  {providerEraLabel(entry.provider)}
                </p>
              </li>
            );
          }
          const season = entry.item;
          return (
            <li
              key={season.year}
              className="flex items-start gap-4 border-b border-league-border/60 py-4"
            >
              <TeamLogo name={season.teamName} logoPath={season.logoPath} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-3">
                  <Link
                    to="/league/$leagueSlug/seasons/$year"
                    params={{ leagueSlug, year: String(season.year) }}
                    className="font-display text-3xl text-league-accent hover:text-league-fg"
                  >
                    {season.year}
                  </Link>
                  {season.finalRank !== null ? (
                    <span className="font-display text-xs tracking-[0.15em] text-league-muted uppercase">
                      <T>Place</T> {season.finalRank}
                    </span>
                  ) : null}
                </div>
                <p className="font-serif text-lg italic">{season.teamName}</p>
                <p className="mt-2 text-sm text-league-muted">
                  {formatRecord(season.wins, season.losses, season.ties)} ·{' '}
                  {formatWinPct(season.winPct)} · PF{' '}
                  {formatAggregatedPoints(season.pointsFor, locale)} · <T>Luck</T>{' '}
                  {formatLuck(season.luck)} · {season.placementPoints} <T>pts</T>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: React.ReactNode; value: string }) {
  return (
    <div>
      <dt className="font-display text-xs tracking-[0.2em] text-league-muted uppercase">{label}</dt>
      <dd className="mt-1 font-display text-2xl">{value}</dd>
    </div>
  );
}
