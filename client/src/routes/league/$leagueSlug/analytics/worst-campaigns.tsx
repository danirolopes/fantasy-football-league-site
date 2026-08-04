import { createFileRoute } from '@tanstack/react-router';
import { CampaignBoardPage } from '@/components/archive/campaign-board-page';
import {
  resolveOwnerScope,
  resolveProviderFilter,
  validateAnalyticsSearch,
} from '@/lib/analytics-search';

export const Route = createFileRoute('/league/$leagueSlug/analytics/worst-campaigns')({
  validateSearch: validateAnalyticsSearch,
  component: WorstCampaignsPage,
});

function WorstCampaignsPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  return (
    <CampaignBoardPage
      leagueSlug={leagueSlug}
      board="worst"
      provider={resolveProviderFilter(search)}
      scope={resolveOwnerScope(search)}
    />
  );
}
