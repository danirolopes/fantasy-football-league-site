import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { OwnerCareerView } from '@/components/archive/owner-career';
import { AnalyticsLoading } from '@/components/archive/analytics-board';
import { resolveProviderFilter, validateAnalyticsSearch } from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';
import type { Id } from '../../../../../../convex/_generated/dataModel';

export const Route = createFileRoute('/league/$leagueSlug/owners/$ownerId')({
  validateSearch: validateAnalyticsSearch,
  component: OwnerCareerPage,
});

function OwnerCareerPage() {
  const { leagueSlug, ownerId } = Route.useParams();
  const provider = resolveProviderFilter(Route.useSearch());
  const data = useQuery(api.analytics.getOwnerCareer, {
    slug: leagueSlug,
    ownerId: ownerId as Id<'owners'>,
    provider,
  });

  if (data === undefined) {
    return <AnalyticsLoading />;
  }
  if (data === null) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 md:px-10">
        <h1 className="font-display-heavy text-5xl uppercase">
          <T>Owner not found</T>
        </h1>
      </div>
    );
  }
  if (data.access === 'gated') {
    return null;
  }

  return (
    <OwnerCareerView
      leagueSlug={leagueSlug}
      ownerId={ownerId}
      displayName={data.displayName}
      career={data.career}
      seasons={data.seasons}
      placementTimeline={data.placementTimeline}
      rivalHighlights={data.rivalHighlights}
      provider={provider}
      switchedLeague={data.switchedLeague}
    />
  );
}
