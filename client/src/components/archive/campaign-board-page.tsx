import { useQuery } from 'convex/react';
import { T, useLocale } from 'gt-react';
import type { ReactNode } from 'react';
import {
  AnalyticsBoardShell,
  AnalyticsLoading,
  AnalyticsTable,
  ArchiveUnavailable,
  OwnerLink,
} from '@/components/archive/analytics-board';
import { LuckValue } from '@/components/archive/luck-value';
import {
  formatAggregatedPoints,
  formatRecord,
  formatWinPct,
  type AnalyticsOwnerScope,
  type AnalyticsProviderFilter,
} from '@/lib/analytics-search';
import { api } from '../../../../convex/_generated/api';

export type CampaignBoardKind = 'best' | 'worst' | 'lucky' | 'unlucky';

const BOARD_COPY: Record<
  CampaignBoardKind,
  { title: ReactNode; blurb: ReactNode; showLuck: boolean }
> = {
  best: {
    title: <T>Best campaigns</T>,
    blurb: <T>Highest win% for one Owner’s Team in one Season — including playoffs.</T>,
    showLuck: false,
  },
  worst: {
    title: <T>Worst campaigns</T>,
    blurb: <T>Lowest win% for one Owner’s Team in one Season — including playoffs.</T>,
    showLuck: false,
  },
  lucky: {
    title: <T>Most lucky</T>,
    blurb: <T>Biggest surplus of actual wins over expected wins in a Season.</T>,
    showLuck: true,
  },
  unlucky: {
    title: <T>Most unlucky</T>,
    blurb: <T>Biggest deficit of actual wins versus expected wins in a Season.</T>,
    showLuck: true,
  },
};

export function CampaignBoardPage({
  leagueSlug,
  board,
  provider,
  scope,
}: {
  leagueSlug: string;
  board: CampaignBoardKind;
  provider: AnalyticsProviderFilter;
  scope: AnalyticsOwnerScope;
}) {
  const locale = useLocale();
  const copy = BOARD_COPY[board];
  const data = useQuery(api.analytics.getSeasonRecords, {
    slug: leagueSlug,
    board,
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
      eyebrow={<T>Season records</T>}
      title={copy.title}
      blurb={copy.blurb}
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
          <T key="y">Season</T>,
          <T key="rec">Record</T>,
          <T key="wp">Win%</T>,
          <T key="pf">PF</T>,
          ...(copy.showLuck ? [<T key="l">Luck</T>] : []),
        ]}
      >
        {data.rows.map((row, index) => (
          <tr
            key={`${row.ownerId}-${row.seasonYear}-${index}`}
            className="border-b border-league-border/60"
          >
            <td className="py-3 pr-4 font-display text-league-accent">{index + 1}</td>
            <td className="py-3 pr-4">
              <OwnerLink leagueSlug={leagueSlug} ownerId={row.ownerId} ownerSlug={row.ownerSlug}>
                <span className="font-display text-lg">{row.displayName}</span>
              </OwnerLink>
              <p className="font-serif text-sm italic text-league-muted">{row.teamName}</p>
            </td>
            <td className="py-3 pr-4">{row.seasonYear}</td>
            <td className="py-3 pr-4">{formatRecord(row.wins, row.losses, row.ties)}</td>
            <td className="py-3 pr-4">{formatWinPct(row.winPct)}</td>
            <td className="py-3 pr-4">{formatAggregatedPoints(row.pointsFor, locale)}</td>
            {copy.showLuck ? (
              <td className="py-3 pr-4">
                <LuckValue luck={row.luck} expectedWins={row.expectedWins} />
              </td>
            ) : null}
          </tr>
        ))}
      </AnalyticsTable>
    </AnalyticsBoardShell>
  );
}
