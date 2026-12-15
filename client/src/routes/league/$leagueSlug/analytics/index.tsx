import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import type { ReactNode } from 'react';
import { AnalyticsLoading, ArchiveUnavailable } from '@/components/archive/analytics-board';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/')({
  component: AnalyticsHubPage,
});

const LEAGUE_RECORDS = [
  {
    to: '/league/$leagueSlug/analytics/all-time' as const,
    title: <T>All-time standings</T>,
    blurb: <T>Career W-L-T across every completed Matchup.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/placement-points' as const,
    title: <T>Placement points</T>,
    blurb: <T>Fibonacci-scale career board from final Season place.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/top-scores' as const,
    title: <T>Highest & lowest scores</T>,
    blurb: <T>Top-10 Team-side scoring performances.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/blowouts' as const,
    title: <T>Largest blowouts</T>,
    blurb: <T>Widest winning margins in completed Matchups.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/margins' as const,
    title: <T>Thinnest margins</T>,
    blurb: <T>Closest finishes — ties excluded.</T>,
  },
];

const SEASON_RECORDS = [
  {
    to: '/league/$leagueSlug/analytics/best-campaigns' as const,
    title: <T>Best campaigns</T>,
    blurb: <T>Highest win% for one Owner’s Team in one Season.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/worst-campaigns' as const,
    title: <T>Worst campaigns</T>,
    blurb: <T>Lowest win% for one Owner’s Team in one Season.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/most-lucky' as const,
    title: <T>Most lucky</T>,
    blurb: <T>Biggest surplus of actual wins over expected.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/most-unlucky' as const,
    title: <T>Most unlucky</T>,
    blurb: <T>Biggest deficit of actual wins versus expected.</T>,
  },
];

const RIVALRY_RECORDS = [
  {
    to: '/league/$leagueSlug/analytics/rivalry' as const,
    title: <T>Most lopsided</T>,
    blurb: <T>Top-10 series farthest from .500.</T>,
  },
  {
    to: '/league/$leagueSlug/analytics/rivalry-matrix' as const,
    title: <T>Record matrix</T>,
    blurb: <T>Owner head-to-head grid.</T>,
  },
];

function AnalyticsHubPage() {
  const { leagueSlug } = Route.useParams();
  const meta = useQuery(api.analytics.getHubMeta, { slug: leagueSlug });

  if (meta === undefined) {
    return <AnalyticsLoading />;
  }
  if (meta === null || meta.access === 'gated') {
    return <ArchiveUnavailable />;
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:px-10">
      <h1 className="font-display-heavy text-3xl tracking-tight uppercase md:text-6xl">
        <T>Analytics</T>
      </h1>
      <p className="mt-3 font-serif text-xl italic text-league-muted">
        <T>Records carved from every completed Matchup.</T>
      </p>

      <Category title={<T>League records</T>} links={LEAGUE_RECORDS} leagueSlug={leagueSlug} />
      <Category title={<T>Season records</T>} links={SEASON_RECORDS} leagueSlug={leagueSlug} />
      <Category title={<T>Rivalry records</T>} links={RIVALRY_RECORDS} leagueSlug={leagueSlug} />
    </div>
  );
}

function Category({
  title,
  links,
  leagueSlug,
}: {
  title: ReactNode;
  links: Array<{
    to:
      | (typeof LEAGUE_RECORDS)[number]['to']
      | (typeof SEASON_RECORDS)[number]['to']
      | (typeof RIVALRY_RECORDS)[number]['to'];
    title: ReactNode;
    blurb: ReactNode;
  }>;
  leagueSlug: string;
}) {
  return (
    <section className="mt-16">
      <h2 className="font-display text-sm tracking-[0.25em] text-league-accent uppercase">
        {title}
      </h2>
      <ul className="mt-6 space-y-6">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              params={{ leagueSlug }}
              className="group block border-b border-league-border pb-6"
            >
              <p className="font-display text-3xl text-league-accent transition-colors group-hover:text-league-fg">
                {link.title}
              </p>
              <p className="mt-1 font-serif text-lg italic text-league-muted">{link.blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
