import { createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { createLeagueHostRewrite, shouldEnableLeagueHostRewrite } from '@/lib/league-host-rewrite';
import type { RouterAuthContext } from '@/lib/router-auth-context';

export const router = createRouter({
  routeTree,
  rewrite: shouldEnableLeagueHostRewrite() ? createLeagueHostRewrite() : undefined,
  context: {
    auth: {
      isAuthenticated: false,
    },
  } satisfies RouterAuthContext,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
