import { Link, createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T, t } from 'gt-react';
import type { ReactNode } from 'react';
import { AnalyticsLoading, ArchiveUnavailable } from '@/components/archive/analytics-board';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/analytics/')({
  component: AnalyticsHubPage,
});

const LEAGUE_RECORDS = [
  {
    to: '/league/$leagueSlug/analytics/all-time' as const,
    title: t('All-time standings'),
    blurb: t('Career W-L-T across every completed Matchup.'),
  },
  {
    to: '/league/$leagueSlug/analytics/placement-points' as const,
    title: t('Placement points'),
    blurb: t('F1-scale career board from final Season place.'),
  },
  {
    to: '/league/$leagueSlug/analytics/top-scores' as const,
    title: t('Highest & lowest scores'),
    blurb: t('Top-10 Team-side scoring performances.'),
  },
  {
    to: '/league/$leagueSlug/analytics/blowouts' as const,
    title: t('Largest blowouts'),
    blurb: t('Widest winning margins in completed Matchups.'),
  },
  {
    to: '/league/$leagueSlug/analytics/margins' as const,
    title: t('Thinnest margins'),
    blurb: t('Closest finishes — ties excluded.'),
  },
];

const SEASON_RECORDS = [
  {
    to: '/league/$leagueSlug/analytics/best-campaigns' as const,
    title: t('Best campaigns'),
    blurb: t('Highest win% for one Owner’s Team in one Season.'),
  },
  {
    to: '/league/$leagueSlug/analytics/worst-campaigns' as const,
    title: t('Worst campaigns'),
    blurb: t('Lowest win% for one Owner’s Team in one Season.'),
  },
  {
    to: '/league/$leagueSlug/analytics/most-lucky' as const,
    title: t('Most lucky'),
    blurb: t('Biggest surplus of actual wins over expected.'),
  },
  {
    to: '/league/$leagueSlug/analytics/most-unlucky' as const,
    title: t('Most unlucky'),
    blurb: t('Biggest deficit of actual wins versus expected.'),
  },
];

const RIVALRY_RECORDS = [
  {
    to: '/league/$leagueSlug/analytics/rivalry' as const,
    title: t('Most lopsided'),
    blurb: t('Top-10 series farthest from .500.'),
  },
  {
    to: '/league/$leagueSlug/analytics/rivalry-matrix' as const,
    title: t('Record matrix'),
    blurb: t('Owner head-to-head grid.'),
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
      <h1 className="font-display-heavy text-5xl tracking-tight uppercase md:text-6xl">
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
    title: string;
    blurb: string;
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
