import { createFileRoute } from '@tanstack/react-router';
import { CampaignBoardPage } from '@/components/archive/campaign-board-page';
import {
  resolveOwnerScope,
  resolveProviderFilter,
  validateAnalyticsSearch,
} from '@/lib/analytics-search';

export const Route = createFileRoute('/league/$leagueSlug/analytics/most-lucky')({
  validateSearch: validateAnalyticsSearch,
  component: MostLuckyPage,
});

function MostLuckyPage() {
  const { leagueSlug } = Route.useParams();
  const search = Route.useSearch();
  return (
    <CampaignBoardPage
      leagueSlug={leagueSlug}
      board="lucky"
      provider={resolveProviderFilter(search)}
      scope={resolveOwnerScope(search)}
    />
  );
}
