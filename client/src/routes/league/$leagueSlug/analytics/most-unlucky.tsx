import { createFileRoute } from '@tanstack/react-router';
import { CampaignBoardPage } from '@/components/archive/campaign-board-page';
import {
  resolveOwnerScope,
  resolveProviderFilter,
  validateAnalyticsSearch,
} from '@/lib/analytics-search';

export const Route = createFileRoute('/league/$leagueSlug/analytics/most-unlucky')({
  validateSearch: validateAnalyticsSearch,
  component: MostUnluckyPage,
});

function MostUnluckyPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  return (
    <CampaignBoardPage
      leagueSlug={leagueSlug}
      board="unlucky"
      provider={resolveProviderFilter(search)}
      scope={resolveOwnerScope(search)}
    />
  );
}
