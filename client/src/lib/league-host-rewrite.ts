import type { LocationRewrite } from '@tanstack/react-router';
import {
  FANTASY_HOF_APEX,
  isLeagueHostPassthroughPath,
  parseLeagueSlugFromHostname,
  RESERVED_LEAGUE_LABELS,
} from '@/lib/league-host';

/**
 * Production fantasyhof rewrite (attach only when {@link shouldEnableLeagueHostRewrite}):
 * - **input:** League hostname + path → `/league/{slug}` + path (`/invite/…` and other
 *   apex passthrough paths are not prefixed)
 * - **output:** `/league/{slug}…` → League hostname + stripped path (SPA Links keep public URLs)
 */
export function createLeagueHostRewrite(): LocationRewrite {
  return {
    input: ({ url }) => {
      const slug = parseLeagueSlugFromHostname(url.hostname);
      if (!slug) {
        return url;
      }
      if (isLeagueHostPassthroughPath(url.pathname)) {
        return url;
      }
      if (url.pathname === `/league/${slug}` || url.pathname.startsWith(`/league/${slug}/`)) {
        return url;
      }
      const suffix = url.pathname === '/' ? '/' : url.pathname;
      url.pathname = suffix === '/' ? `/league/${slug}/` : `/league/${slug}${suffix}`;
      return url;
    },
    output: ({ url }) => {
      const match = url.pathname.match(/^\/league\/([^/]+)(\/.*)?$/);
      if (!match) {
        return url;
      }
      const slug = match[1];
      if (!slug || RESERVED_LEAGUE_LABELS.has(slug)) {
        return url;
      }
      url.protocol = 'https:';
      url.hostname = `${slug}.${FANTASY_HOF_APEX}`;
      url.pathname = match[2] || '/';
      return url;
    },
  };
}

/** Enable rewrite only when the document is served from fantasyhof.com.br (+ wildcard). */
export function shouldEnableLeagueHostRewrite(
  hostname = typeof window !== 'undefined' ? window.location.hostname : ''
): boolean {
  return hostname === FANTASY_HOF_APEX || hostname.endsWith(`.${FANTASY_HOF_APEX}`);
}
