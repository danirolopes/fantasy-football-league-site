import { Link } from '@tanstack/react-router';
import { T, useLocale } from 'gt-react';
import type { ReactNode } from 'react';
import { OwnerLink } from '@/components/archive/analytics-board';
import { LuckValue } from '@/components/archive/luck-value';
import { OwnerPlacementChart } from '@/components/archive/owner-placement-chart';
import { ProviderFilter } from '@/components/archive/provider-filter';
import { TeamLogo } from '@/components/archive/team-logo';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import { withEraDividers, providerEraLabel } from '@/lib/provider-era';
import {
  formatAggregatedPoints,
  formatOrdinal,
  formatRecord,
  formatWinPct,
  type AnalyticsProvider,
  type AnalyticsProviderFilter,
} from '@/lib/analytics-search';

type CareerSeason = {
  year: number;
  provider: 'nfl_fantasy' | 'sleeper' | 'espn';
  teamName: string;
  logoPath: string | null;
  finalRank: number | null;
  teamCount: number;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  pointsAgainst: number;
  luck: number;
  expectedWins: number;
  placementPoints: number;
};

type RivalSeries = {
  opponentOwnerId: string;
  opponentOwnerSlug: string;
  opponentDisplayName: string;
  wins: number;
  losses: number;
  ties: number;
  gamesPlayed: number;
  winPct: number;
};

export function OwnerCareerView({
  leagueSlug,
  ownerId,
  ownerSlug,
  displayName,
  career,
  seasons,
  placementTimeline,
  rivalHighlights,
  provider,
  switchedLeague,
  providers,
}: {
  leagueSlug: string;
  ownerId: string;
  ownerSlug: string;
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
  placementTimeline: Array<{
    year: number;
    finalRank: number | null;
    teamCount: number;
    played: boolean;
  }>;
  rivalHighlights: {
    algoz: RivalSeries | null;
    fregues: RivalSeries | null;
  };
  provider: AnalyticsProviderFilter;
  switchedLeague: boolean;
  providers: AnalyticsProvider[];
}) {
  const locale = useLocale();
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);
  const rows = withEraDividers(seasons.map((s) => ({ ...s, year: s.year, provider: s.provider })));
  const hasRivalHighlights = rivalHighlights.algoz !== null || rivalHighlights.fregues !== null;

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
      <h1 className="mt-2 break-words font-display-heavy text-3xl tracking-tight uppercase md:text-6xl">
        {displayName}
        {isMyClaimedOwner(myClaimOwnerId, ownerId) ? <YouTag /> : null}
      </h1>
      <p className="mt-3 font-serif text-xl italic text-league-muted">
        <T>Career chapters across every Season.</T>
      </p>
      <ProviderFilter current={provider} switchedLeague={switchedLeague} providers={providers} />

      <dl className="mt-12 grid grid-cols-2 gap-6 border-t border-league-border pt-8 md:grid-cols-4">
        <Stat label={<T>Record</T>} value={formatRecord(career.wins, career.losses, career.ties)} />
        <Stat label={<T>Win%</T>} value={formatWinPct(career.winPct)} />
        <Stat label={<T>Placement pts</T>} value={String(career.placementPoints)} />
        <Stat label={<T>Seasons</T>} value={String(career.seasonsPlayed)} />
        <Stat label={<T>PF</T>} value={formatAggregatedPoints(career.pointsFor, locale)} />
        <Stat label={<T>PA</T>} value={formatAggregatedPoints(career.pointsAgainst, locale)} />
        <Stat label={<T>Games</T>} value={String(career.gamesPlayed)} />
      </dl>

      {hasRivalHighlights ? (
        <section className="mt-12 border-t border-league-border pt-8">
          <h2 className="mb-6 font-display text-2xl tracking-wide uppercase">
            <T>Rivals</T>
          </h2>
          <div className="grid gap-8 md:grid-cols-2">
            <RivalCard
              leagueSlug={leagueSlug}
              label={<T>Biggest nemesis</T>}
              hint={<T>Lowest series win% among active Owners</T>}
              series={rivalHighlights.algoz}
            />
            <RivalCard
              leagueSlug={leagueSlug}
              label={<T>Biggest punching bag</T>}
              hint={<T>Highest series win% among active Owners</T>}
              series={rivalHighlights.fregues}
            />
          </div>
        </section>
      ) : null}

      <OwnerPlacementChart timeline={placementTimeline} />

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
                    to="/league/$leagueSlug/seasons/$year/teams/$ownerSlug"
                    params={{
                      leagueSlug,
                      year: String(season.year),
                      ownerSlug,
                    }}
                    className="font-display text-3xl text-league-accent hover:text-league-fg"
                  >
                    {season.year}
                  </Link>
                  <span className="font-display text-xs font-bold tracking-[0.15em] text-league-fg uppercase">
                    {season.finalRank !== null ? (
                      <>
                        {formatOrdinal(season.finalRank, locale)} <T>Place</T> |{' '}
                      </>
                    ) : null}
                    {season.placementPoints} <T>pts</T>
                  </span>
                </div>
                <p className="break-words font-serif text-lg italic">{season.teamName}</p>
                <p className="mt-2 text-sm text-league-muted">
                  <span className="font-bold text-league-fg">
                    {formatRecord(season.wins, season.losses, season.ties)}
                  </span>{' '}
                  · {formatWinPct(season.winPct)} · PF{' '}
                  {formatAggregatedPoints(season.pointsFor, locale)} · <T>Luck</T>{' '}
                  <LuckValue luck={season.luck} expectedWins={season.expectedWins} />
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: ReactNode; value: string }) {
  return (
    <div>
      <dt className="font-display text-xs tracking-[0.2em] text-league-muted uppercase">{label}</dt>
      <dd className="mt-1 font-display text-2xl">{value}</dd>
    </div>
  );
}

function RivalCard({
  leagueSlug,
  label,
  hint,
  series,
}: {
  leagueSlug: string;
  label: ReactNode;
  hint: ReactNode;
  series: RivalSeries | null;
}) {
  if (!series) {
    return (
      <div>
        <p className="font-display text-xs tracking-[0.2em] text-league-muted uppercase">{label}</p>
        <p className="mt-2 font-serif italic text-league-muted">
          <T>Not enough head-to-head games yet.</T>
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="font-display text-xs tracking-[0.2em] text-league-muted uppercase">{label}</p>
      <p className="mt-1 font-serif text-sm italic text-league-muted">{hint}</p>
      <p className="mt-3 font-display text-3xl">
        <OwnerLink
          leagueSlug={leagueSlug}
          ownerId={series.opponentOwnerId}
          ownerSlug={series.opponentOwnerSlug}
        >
          {series.opponentDisplayName}
        </OwnerLink>
      </p>
      <p className="mt-2 text-sm text-league-muted">
        {formatRecord(series.wins, series.losses, series.ties)} · {formatWinPct(series.winPct)} ·{' '}
        {series.gamesPlayed} <T>GP</T>
      </p>
    </div>
  );
}
