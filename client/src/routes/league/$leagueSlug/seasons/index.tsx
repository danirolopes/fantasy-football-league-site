import { createFileRoute, redirect } from '@tanstack/react-router';

/** Legacy `/seasons` index — Seasons lives on League home. */
export const Route = createFileRoute('/league/$leagueSlug/seasons/')({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: '/league/$leagueSlug',
      params: { leagueSlug: params.leagueSlug },
    });
  },
  component: () => null,
});
