import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { T } from 'gt-react';
import { OwnerCareerView } from '@/components/archive/owner-career';
import { AnalyticsLoading } from '@/components/archive/analytics-board';
import { resolveProviderFilter, validateAnalyticsSearch } from '@/lib/analytics-search';
import { api } from '../../../../../../convex/_generated/api';

export const Route = createFileRoute('/league/$leagueSlug/owners/$ownerSlug')({
  validateSearch: validateAnalyticsSearch,
  component: OwnerCareerPage,
});

function OwnerCareerPage() {
  const { leagueSlug, ownerSlug } = Route.useParams();
  const provider = resolveProviderFilter(Route.useSearch());
  const data = useQuery(api.analytics.getOwnerCareer, {
    slug: leagueSlug,
    ownerSlug,
    provider,
  });

  if (data === undefined) {
    return <AnalyticsLoading />;
  }
  if (data === null) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 md:px-10">
        <h1 className="font-display-heavy text-3xl uppercase md:text-4xl">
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
      ownerId={data.ownerId}
      ownerSlug={data.ownerSlug}
      displayName={data.displayName}
      career={data.career}
      seasons={data.seasons}
      placementTimeline={data.placementTimeline}
      rivalHighlights={data.rivalHighlights}
      provider={provider}
      switchedLeague={data.switchedLeague}
      providers={data.providers}
    />
  );
}
