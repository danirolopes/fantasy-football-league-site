import { createFileRoute } from '@tanstack/react-router';
import { CampaignBoardPage } from '@/components/archive/campaign-board-page';
import {
  resolveOwnerScope,
  resolveProviderFilter,
  validateAnalyticsSearch,
} from '@/lib/analytics-search';

export const Route = createFileRoute('/league/$leagueSlug/analytics/best-campaigns')({
  validateSearch: validateAnalyticsSearch,
  component: BestCampaignsPage,
});

function BestCampaignsPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  return (
    <CampaignBoardPage
      leagueSlug={leagueSlug}
      board="best"
      provider={resolveProviderFilter(search)}
      scope={resolveOwnerScope(search)}
    />
  );
}
