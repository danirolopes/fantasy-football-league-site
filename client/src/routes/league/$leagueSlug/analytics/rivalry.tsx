import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T, useLocale } from 'gt-react';
import {
  AnalyticsBoardShell,
  AnalyticsLoading,
  AnalyticsTable,
  ArchiveUnavailable,
  OwnerLink,
} from '@/components/archive/analytics-board';
import {
  formatAggregatedPoints,
  formatRecord,
  formatWinPct,
  validateAnalyticsSearch,
  resolveOwnerScope,
  resolveProviderFilter,
} from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/rivalry')({
  validateSearch: validateAnalyticsSearch,
  component: RivalryPage,
});

function RivalryPage() {
  const { leagueSlug } = Route.useParams();
  const locale = useLocale();
  const search = Route.useSearch();
  const provider = resolveProviderFilter(search);
  const scope = resolveOwnerScope(search);
  const data = useQuery(api.analytics.getRivalries, { slug: leagueSlug, provider, scope });

  if (data === undefined) {
    return <AnalyticsLoading />;
  }
  if (data === null || data.access === 'gated') {
    return <ArchiveUnavailable />;
  }

  return (
    <AnalyticsBoardShell
      leagueSlug={leagueSlug}
      eyebrow={<T>Rivalry records</T>}
      title={<T>Most lopsided</T>}
      blurb={<T>Top-10 Owner series farthest from .500 — min 3 games, ranked by win%.</T>}
      provider={provider}
      scope={scope}
      switchedLeague={data.switchedLeague}
      providers={data.providers}
    >
      <AnalyticsTable
        empty={data.rows.length === 0}
        headers={[
          <T key="r">#</T>,
          <T key="p">Pair</T>,
          <T key="rec">Series</T>,
          <T key="wp">Win%</T>,
          <T key="gp">GP</T>,
          <T key="pf">PF / PA</T>,
        ]}
      >
        {data.rows.map((row, index) => (
          <tr key={`${row.ownerAId}-${row.ownerBId}`} className="border-b border-league-border/60">
            <td className="py-3 pr-4 font-display text-league-accent">{index + 1}</td>
            <td className="py-3 pr-4 font-display text-lg">
              <OwnerLink leagueSlug={leagueSlug} ownerId={row.ownerAId} ownerSlug={row.ownerASlug}>
                {row.ownerADisplayName}
              </OwnerLink>
              <span className="text-league-muted"> vs </span>
              <OwnerLink leagueSlug={leagueSlug} ownerId={row.ownerBId} ownerSlug={row.ownerBSlug}>
                {row.ownerBDisplayName}
              </OwnerLink>
            </td>
            <td className="py-3 pr-4">{formatRecord(row.wins, row.losses, row.ties)}</td>
            <td className="py-3 pr-4">{formatWinPct(row.winPct)}</td>
            <td className="py-3 pr-4">{row.gamesPlayed}</td>
            <td className="py-3 pr-4">
              {formatAggregatedPoints(row.pointsFor, locale)} /{' '}
              {formatAggregatedPoints(row.pointsAgainst, locale)}
            </td>
          </tr>
        ))}
      </AnalyticsTable>
      <p className="mt-6 font-serif text-sm italic text-league-muted">
        <T>
          Series record is from the dominant Owner’s perspective. Active = Teams in the latest
          Season.
        </T>
      </p>
    </AnalyticsBoardShell>
  );
}
