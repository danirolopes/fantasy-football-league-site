import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import {
  AnalyticsBoardShell,
  AnalyticsLoading,
  AnalyticsTable,
  ArchiveUnavailable,
} from '@/components/archive/analytics-board';
import { YouTag, isMyClaimedOwner, useMyClaimOwnerId } from '@/components/archive/you-tag';
import {
  formatScore,
  resolveOwnerScope,
  resolveProviderFilter,
  validateAnalyticsSearch,
} from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/blowouts')({
  validateSearch: validateAnalyticsSearch,
  component: BlowoutsPage,
});

function BlowoutsPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  const provider = resolveProviderFilter(search);
  const scope = resolveOwnerScope(search);
  const myClaimOwnerId = useMyClaimOwnerId(leagueSlug);
  const data = useQuery(api.analytics.getMarginBoard, {
    slug: leagueSlug,
    direction: 'blowout',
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
      title={<T>Largest blowouts</T>}
      blurb={<T>Biggest |score diff| in completed Matchups.</T>}
      provider={provider}
      scope={scope}
      switchedLeague={data.switchedLeague}
      providers={data.providers}
    >
      <AnalyticsTable
        empty={data.rows.length === 0}
        headers={[
          <T key="r">#</T>,
          <T key="m">Matchup</T>,
          <T key="diff">Margin</T>,
          <T key="w">Week</T>,
        ]}
      >
        {data.rows.map((row, index) => (
          <tr key={row.matchupId} className="border-b border-league-border/60">
            <td className="py-3 pr-4 font-display text-league-accent">{index + 1}</td>
            <td className="py-3 pr-4">
              <Link
                to="/league/$leagueSlug/seasons/$year/matchups/$matchupId"
                params={{
                  leagueSlug,
                  year: String(row.seasonYear),
                  matchupId: row.matchupId,
                }}
                className="hover:text-league-accent"
              >
                <span className="font-display text-lg">
                  {row.winnerDisplayName}
                  {isMyClaimedOwner(myClaimOwnerId, row.winnerOwnerId) ? <YouTag /> : null}
                </span>
                <span className="text-league-muted"> {formatScore(row.winnerScore)}</span>
                <span className="mx-2 text-league-muted">–</span>
                <span className="font-display text-lg">
                  {row.loserDisplayName}
                  {isMyClaimedOwner(myClaimOwnerId, row.loserOwnerId) ? <YouTag /> : null}
                </span>
                <span className="text-league-muted"> {formatScore(row.loserScore)}</span>
              </Link>
            </td>
            <td className="py-3 pr-4 font-display text-xl text-league-accent">
              {formatScore(row.margin)}
            </td>
            <td className="py-3 pr-4">
              {row.seasonYear} · <T>Wk</T> {row.week}
            </td>
          </tr>
        ))}
      </AnalyticsTable>
    </AnalyticsBoardShell>
  );
}
