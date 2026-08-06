import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import {
  AnalyticsBoardShell,
  AnalyticsLoading,
  ArchiveUnavailable,
  OwnerLink,
} from '@/components/archive/analytics-board';
import {
  formatRecord,
  validateAnalyticsSearch,
  resolveOwnerScope,
  resolveProviderFilter,
} from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/rivalry-matrix')({
  validateSearch: validateAnalyticsSearch,
  component: RivalryMatrixPage,
});

function RivalryMatrixPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  const provider = resolveProviderFilter(search);
  const scope = resolveOwnerScope(search);
  const data = useQuery(api.analytics.getRivalryMatrix, { slug: leagueSlug, provider, scope });

  if (data === undefined) {
    return <AnalyticsLoading />;
  }
  if (data === null || data.access === 'gated') {
    return <ArchiveUnavailable />;
  }

  const empty = data.owners.length === 0;

  return (
    <AnalyticsBoardShell
      leagueSlug={leagueSlug}
      eyebrow={<T>Rivalry records</T>}
      title={<T>Record matrix</T>}
      blurb={<T>Owner head-to-head — each cell is the row Owner’s series.</T>}
      provider={provider}
      scope={scope}
      switchedLeague={data.switchedLeague}
      providers={data.providers}
      wide
    >
      {empty ? (
        <p className="font-serif italic text-league-muted">
          <T>No records for this Provider filter.</T>
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-max min-w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-league-border font-display text-xs tracking-[0.15em] text-league-muted uppercase">
                <th className="sticky left-0 z-10 bg-league-bg py-3 pr-4 font-normal">
                  <T>Owner</T>
                </th>
                {data.owners.map((owner) => (
                  <th
                    key={owner.ownerId}
                    className="max-w-[7rem] truncate px-2 py-3 text-center font-normal"
                    title={owner.displayName}
                  >
                    <OwnerLink
                      leagueSlug={leagueSlug}
                      ownerId={owner.ownerId}
                      ownerSlug={owner.ownerSlug}
                    >
                      {owner.displayName}
                    </OwnerLink>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.ownerId} className="border-b border-league-border/60">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-league-bg py-3 pr-4 text-left font-display text-sm font-normal"
                  >
                    <OwnerLink
                      leagueSlug={leagueSlug}
                      ownerId={row.ownerId}
                      ownerSlug={row.ownerSlug}
                    >
                      {row.displayName}
                    </OwnerLink>
                  </th>
                  {row.cells.map((cell, colIndex) => {
                    const colOwner = data.owners[colIndex];
                    const key = colOwner?.ownerId ?? String(colIndex);
                    if (row.ownerId === colOwner?.ownerId) {
                      return (
                        <td
                          key={key}
                          className="px-2 py-3 text-center font-serif text-league-muted/40"
                        >
                          —
                        </td>
                      );
                    }
                    if (!cell) {
                      return (
                        <td
                          key={key}
                          className="px-2 py-3 text-center font-serif text-sm text-league-muted"
                        >
                          ·
                        </td>
                      );
                    }
                    return (
                      <td
                        key={key}
                        className="px-2 py-3 text-center font-display text-sm tabular-nums"
                        title={`${formatRecord(cell.wins, cell.losses, cell.ties)} (${cell.gamesPlayed} GP)`}
                      >
                        {formatRecord(cell.wins, cell.losses, cell.ties)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-6 font-serif text-sm italic text-league-muted">
        <T>Active = Owners with a Team in the latest Season. Empty cells mean no completed H2H.</T>
      </p>
    </AnalyticsBoardShell>
  );
}
