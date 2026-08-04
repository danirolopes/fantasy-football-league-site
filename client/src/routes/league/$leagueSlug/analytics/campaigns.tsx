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
  formatLuck,
  formatRecord,
  formatWinPct,
  validateAnalyticsSearch,
  resolveProviderFilter,
} from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/campaigns')({
  validateSearch: validateAnalyticsSearch,
  component: CampaignsPage,
});

type Campaign = {
  ownerId: string;
  displayName: string;
  teamName: string;
  seasonYear: number;
  wins: number;
  losses: number;
  ties: number;
  winPct: number;
  pointsFor: number;
  luck: number;
};

function CampaignBoard({
  leagueSlug,
  title,
  rows,
  showLuck,
}: {
  leagueSlug: string;
  title: React.ReactNode;
  rows: Campaign[];
  showLuck?: boolean;
}) {
  const locale = useLocale();

  return (
    <section className="mb-16">
      <h2 className="mb-6 font-display text-2xl tracking-wide uppercase">{title}</h2>
      <AnalyticsTable
        empty={rows.length === 0}
        headers={[
          <T key="r">#</T>,
          <T key="o">Owner</T>,
          <T key="y">Season</T>,
          <T key="rec">Record</T>,
          <T key="wp">Win%</T>,
          <T key="pf">PF</T>,
          ...(showLuck ? [<T key="l">Luck</T>] : []),
        ]}
      >
        {rows.map((row, index) => (
          <tr
            key={`${row.ownerId}-${row.seasonYear}-${index}`}
            className="border-b border-league-border/60"
          >
            <td className="py-3 pr-4 font-display text-league-accent">{index + 1}</td>
            <td className="py-3 pr-4">
              <OwnerLink leagueSlug={leagueSlug} ownerId={row.ownerId}>
                <span className="font-display text-lg">{row.displayName}</span>
              </OwnerLink>
              <p className="font-serif text-sm italic text-league-muted">{row.teamName}</p>
            </td>
            <td className="py-3 pr-4">{row.seasonYear}</td>
            <td className="py-3 pr-4">{formatRecord(row.wins, row.losses, row.ties)}</td>
            <td className="py-3 pr-4">{formatWinPct(row.winPct)}</td>
            <td className="py-3 pr-4">{formatAggregatedPoints(row.pointsFor, locale)}</td>
            {showLuck ? <td className="py-3 pr-4">{formatLuck(row.luck)}</td> : null}
          </tr>
        ))}
      </AnalyticsTable>
    </section>
  );
}

function CampaignsPage() {
  const { leagueSlug } = Route.useParams();
  const provider = resolveProviderFilter(Route.useSearch());
  const data = useQuery(api.analytics.getSeasonRecords, { slug: leagueSlug, provider });

  if (data === undefined) {
    return <AnalyticsLoading />;
  }
  if (data === null || data.access === 'gated') {
    return <ArchiveUnavailable />;
  }

  return (
    <AnalyticsBoardShell
      leagueSlug={leagueSlug}
      eyebrow={<T>Season records</T>}
      title={<T>Campaigns</T>}
      blurb={<T>One Owner’s Team in one Season — including playoffs.</T>}
      provider={provider}
      switchedLeague={data.switchedLeague}
    >
      <CampaignBoard leagueSlug={leagueSlug} title={<T>Best campaigns</T>} rows={data.best} />
      <CampaignBoard leagueSlug={leagueSlug} title={<T>Worst campaigns</T>} rows={data.worst} />
      <CampaignBoard leagueSlug={leagueSlug} title={<T>Most lucky</T>} rows={data.lucky} showLuck />
      <CampaignBoard
        leagueSlug={leagueSlug}
        title={<T>Most unlucky</T>}
        rows={data.unlucky}
        showLuck
      />
    </AnalyticsBoardShell>
  );
}
