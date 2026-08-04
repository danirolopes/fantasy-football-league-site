import { createRootRouteWithContext, Outlet, useRouterState } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import NotFound from '@/pages/not-found';
import { isDevToolsEnabled } from '@/lib/dev-tools';
import { buildOgImagePath, getDefaultDescription, usePageMeta } from '@/lib/page-meta';
import type { RouterAuthContext } from '@/lib/router-auth-context';

const rootDescription = getDefaultDescription();

export const Route = createRootRouteWithContext<RouterAuthContext>()({
  component: RootComponent,
  notFoundComponent: NotFound,
});

function RootComponent() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isLeagueRoute = pathname.startsWith('/league/');

  usePageMeta({
    description: rootDescription,
    image: buildOgImagePath('Fantasy HoF'),
    path: pathname,
    enabled: !isLeagueRoute,
  });

  return (
    <>
      <Outlet />
      {isDevToolsEnabled() ? <TanStackRouterDevtools /> : null}
    </>
  );
}
