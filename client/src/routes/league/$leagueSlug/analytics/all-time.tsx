import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T, useLocale } from 'gt-react';
import {
  AnalyticsBoardShell,
  AnalyticsLoading,
  AnalyticsTable,
  ArchiveUnavailable,
  OwnerLink,
} from '@/components/archive/analytics-board';
import { AllTimeRankRace } from '@/components/archive/all-time-rank-race';
import {
  formatAggregatedPoints,
  formatRecord,
  formatWinPct,
  validateAnalyticsSearch,
  resolveOwnerScope,
  resolveProviderFilter,
} from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/all-time')({
  validateSearch: validateAnalyticsSearch,
  component: AllTimePage,
});

function AllTimePage() {
  const { leagueSlug } = Route.useParams();
  const locale = useLocale();
  const search = Route.useSearch();
  const provider = resolveProviderFilter(search);
  const scope = resolveOwnerScope(search);
  const data = useQuery(api.analytics.getAllTimeStandings, { slug: leagueSlug, provider, scope });

  if (data === undefined) {
    return <AnalyticsLoading />;
  }
  if (data === null || data.access === 'gated') {
    return <ArchiveUnavailable />;
  }

  return (
    <AnalyticsBoardShell
      leagueSlug={leagueSlug}
      eyebrow={<T>League records</T>}
      title={<T>All-time standings</T>}
      blurb={
        <T>
          Weighted win% over regular and playoff Matchups, every Season — each year back counts 5%
          less.
        </T>
      }
      wide
      provider={provider}
      scope={scope}
      switchedLeague={data.switchedLeague}
      providers={data.providers}
    >
      <AllTimeRankRace history={data.history} owners={data.rows} />
      <AnalyticsTable
        empty={data.rows.length === 0}
        headers={[
          <T key="r">#</T>,
          <T key="o">Owner</T>,
          <T key="rec">Record</T>,
          <T key="wwp">Weighted</T>,
          <T key="wp">Win%</T>,
          <T key="pf">PF</T>,
          <T key="pa">PA</T>,
          <T key="s">Seasons</T>,
        ]}
      >
        {data.rows.map((row, index) => (
          <tr key={row.ownerId} className="border-b border-league-border/60">
            <td className="py-3 pr-4 font-display text-league-accent">{index + 1}</td>
            <td className="py-3 pr-4 font-display text-lg">
              <OwnerLink leagueSlug={leagueSlug} ownerId={row.ownerId} ownerSlug={row.ownerSlug}>
                {row.displayName}
              </OwnerLink>
            </td>
            <td className="py-3 pr-4">{formatRecord(row.wins, row.losses, row.ties)}</td>
            <td className="py-3 pr-4 text-league-fg">{formatWinPct(row.weightedWinPct)}</td>
            <td className="py-3 pr-4 text-league-muted">{formatWinPct(row.winPct)}</td>
            <td className="py-3 pr-4">{formatAggregatedPoints(row.pointsFor, locale)}</td>
            <td className="py-3 pr-4">{formatAggregatedPoints(row.pointsAgainst, locale)}</td>
            <td className="py-3 pr-4">{row.seasonsPlayed}</td>
          </tr>
        ))}
      </AnalyticsTable>
      <p className="mt-8">
        <Link
          to="/league/$leagueSlug/owners"
          params={{ leagueSlug }}
          className="font-display text-xs tracking-[0.2em] text-league-muted uppercase hover:text-league-accent"
        >
          <T>Browse Owners</T>
        </Link>
      </p>
    </AnalyticsBoardShell>
  );
}
