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
import { RankRace } from '@/components/archive/rank-race';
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
  const locale = useLocale();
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

  const points = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const history = data.history.map((snapshot) => ({
    ...snapshot,
    rows: snapshot.rows.map((row) => ({ ...row, value: row.placementPoints })),
  }));

  return (
    <AnalyticsBoardShell
      leagueSlug={leagueSlug}
      eyebrow={<T>League records</T>}
      title={<T>Placement points</T>}
      blurb={
        <T>
          Final place → 55-34-21-13-8-5-3-2-1-1, last place −15, +10 for a playoff spot, summed
          across Seasons — each year back counts 5% less.
        </T>
      }
      wide
      provider={provider}
      scope={scope}
      switchedLeague={data.switchedLeague}
      providers={data.providers}
    >
      <RankRace
        history={history}
        owners={data.rows}
        formatValue={(value) => `${points.format(value)} pts`}
        caption={
          <T>
            Rank after each Season, with points decayed from that year: every year back counts 5%
            less.
          </T>
        }
      />
      <AnalyticsTable
        empty={data.rows.length === 0}
        headers={[
          <T key="r">#</T>,
          <T key="o">Owner</T>,
          <T key="pts">Points</T>,
          <T key="raw">Raw</T>,
          <T key="t">Titles</T>,
          <T key="2">2nds</T>,
          <T key="p">Playoffs</T>,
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
              {points.format(row.placementPoints)}
            </td>
            <td className="py-3 pr-4 text-league-muted">{row.rawPlacementPoints}</td>
            <td className="py-3 pr-4">{row.championships}</td>
            <td className="py-3 pr-4">{row.seconds}</td>
            <td className="py-3 pr-4">{row.playoffs}</td>
            <td className="py-3 pr-4">{row.lasts}</td>
            <td className="py-3 pr-4">{row.seasonsPlayed}</td>
          </tr>
        ))}
      </AnalyticsTable>
    </AnalyticsBoardShell>
  );
}
