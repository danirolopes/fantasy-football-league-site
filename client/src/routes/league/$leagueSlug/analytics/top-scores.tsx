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
import { ReactionBar } from '@/components/archive/reaction-bar';
import {
  formatScore,
  resolveOwnerScope,
  resolveProviderFilter,
  validateAnalyticsSearch,
} from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';
import type { Id } from '../../../../../../convex/_generated/dataModel';

export const Route = createFileRoute('/league/$leagueSlug/analytics/top-scores')({
  validateSearch: validateAnalyticsSearch,
  component: TopScoresPage,
});

function ScoreBoard({
  leagueSlug,
  leagueId,
  title,
  direction,
  rows,
}: {
  leagueSlug: string;
  leagueId: Id<'leagues'>;
  title: React.ReactNode;
  direction: 'high' | 'low';
  rows: Array<{
    matchupId: string;
    seasonYear: number;
    week: number;
    ownerId: string;
    ownerSlug: string;
    displayName: string;
    teamName: string;
    score: number;
    opponentScore: number;
  }>;
}) {
  return (
    <section className="mb-16">
      <h2 className="mb-6 font-display text-2xl tracking-wide uppercase">{title}</h2>
      <AnalyticsTable
        empty={rows.length === 0}
        headers={[
          <T key="r">#</T>,
          <T key="o">Owner</T>,
          <T key="sc">Score</T>,
          <T key="opp">Opp</T>,
          <T key="w">Week</T>,
          <T key="rx">React</T>,
        ]}
      >
        {rows.map((row, index) => (
          <tr key={`${row.matchupId}-${row.ownerId}`} className="border-b border-league-border/60">
            <td className="py-3 pr-4 font-display text-league-accent">{index + 1}</td>
            <td className="py-3 pr-4">
              <OwnerLink leagueSlug={leagueSlug} ownerId={row.ownerId} ownerSlug={row.ownerSlug}>
                <span className="font-display text-lg">{row.displayName}</span>
              </OwnerLink>
              <p className="font-serif text-sm italic text-league-muted">{row.teamName}</p>
            </td>
            <td className="py-3 pr-4 font-display text-xl">{formatScore(row.score)}</td>
            <td className="py-3 pr-4 text-league-muted">{formatScore(row.opponentScore)}</td>
            <td className="py-3 pr-4">
              {row.seasonYear} · <T>Wk</T> {row.week}
            </td>
            <td className="py-3 pr-4">
              <ReactionBar
                leagueSlug={leagueSlug}
                leagueId={leagueId}
                momentKey={`top_score:${direction}:${row.matchupId}:${row.ownerId}`}
              />
            </td>
          </tr>
        ))}
      </AnalyticsTable>
    </section>
  );
}

function TopScoresPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  const provider = resolveProviderFilter(search);
  const scope = resolveOwnerScope(search);
  const league = useQuery(api.leagues.getBySlug, { slug: leagueSlug });
  const high = useQuery(api.analytics.getTopScores, {
    slug: leagueSlug,
    direction: 'high',
    provider,
    scope,
  });
  const low = useQuery(api.analytics.getTopScores, {
    slug: leagueSlug,
    direction: 'low',
    provider,
    scope,
  });

  if (high === undefined || low === undefined || league === undefined) {
    return <AnalyticsLoading />;
  }
  if (
    high === null ||
    low === null ||
    league === null ||
    high.access === 'gated' ||
    low.access === 'gated' ||
    league.access === 'gated'
  ) {
    return <ArchiveUnavailable />;
  }

  return (
    <AnalyticsBoardShell
      leagueSlug={leagueSlug}
      eyebrow={<T>League records</T>}
      title={<T>Highest & lowest scores</T>}
      blurb={<T>One row per Team-side of a completed Matchup.</T>}
      provider={provider}
      scope={scope}
      switchedLeague={high.switchedLeague}
      providers={high.providers}
    >
      <ScoreBoard
        leagueSlug={leagueSlug}
        leagueId={league.league._id}
        direction="high"
        title={<T>Highest scoring</T>}
        rows={high.rows}
      />
      <ScoreBoard
        leagueSlug={leagueSlug}
        leagueId={league.league._id}
        direction="low"
        title={<T>Lowest scoring</T>}
        rows={low.rows}
      />
    </AnalyticsBoardShell>
  );
}
