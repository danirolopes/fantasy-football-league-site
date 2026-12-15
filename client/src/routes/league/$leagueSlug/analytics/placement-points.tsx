import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import {
  AnalyticsBoardShell,
  AnalyticsLoading,
  AnalyticsTable,
  ArchiveUnavailable,
  OwnerLink,
} from '@/components/archive/analytics-board';
import {
  resolveOwnerScope,
  resolveProviderFilter,
  validateAnalyticsSearch,
} from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/placement-points')({
  validateSearch: validateAnalyticsSearch,
  component: PlacementPointsPage,
});

function PlacementPointsPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  const provider = resolveProviderFilter(search);
  const scope = resolveOwnerScope(search);
  const data = useQuery(api.analytics.getPlacementStandings, {
    slug: leagueSlug,
    provider,
    scope,
  });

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
      title={<T>Placement points</T>}
      blurb={<T>Final place → 25-18-15-12-10-8-6-4-2-1, last place −5, summed across Seasons.</T>}
      provider={provider}
      scope={scope}
      switchedLeague={data.switchedLeague}
      providers={data.providers}
    >
      <AnalyticsTable
        empty={data.rows.length === 0}
        headers={[
          <T key="r">#</T>,
          <T key="o">Owner</T>,
          <T key="pts">Points</T>,
          <T key="t">Titles</T>,
          <T key="2">2nds</T>,
          <T key="l">Lasts</T>,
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
            <td className="py-3 pr-4 font-display text-xl text-league-accent">
              {row.placementPoints}
            </td>
            <td className="py-3 pr-4">{row.championships}</td>
            <td className="py-3 pr-4">{row.seconds}</td>
            <td className="py-3 pr-4">{row.lasts}</td>
            <td className="py-3 pr-4">{row.seasonsPlayed}</td>
          </tr>
        ))}
      </AnalyticsTable>
    </AnalyticsBoardShell>
  );
}
