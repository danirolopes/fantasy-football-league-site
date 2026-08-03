import { Outlet, createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/league/$leagueSlug/seasons/$year')({
  component: SeasonYearLayout,
});

function SeasonYearLayout() {
  return <Outlet />;
}
