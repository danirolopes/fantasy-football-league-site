/** Mirrors shared/league-host — kept in-convex so the bundler stays self-contained. */
const FANTASY_HOF_APEX = 'fantasyhof.com.br';

const RESERVED_LEAGUE_LABELS = new Set(['www', 'app', 'api', 'admin', 'auth', 'mail', 'static']);

function isFantasyHofApexHost(hostname: string): boolean {
  return hostname === FANTASY_HOF_APEX || hostname === `www.${FANTASY_HOF_APEX}`;
}

function parseLeagueSlugFromHostname(hostname: string): string | null {
  if (!hostname.endsWith(`.${FANTASY_HOF_APEX}`)) {
    return null;
  }
  const sub = hostname.slice(0, -(FANTASY_HOF_APEX.length + 1));
  if (!sub || sub.includes('.') || RESERVED_LEAGUE_LABELS.has(sub)) {
    return null;
  }
  return sub;
}

function isAllowedAbsoluteFantasyHofRedirect(redirect: string): boolean {
  try {
    const url = new URL(redirect);
    if (url.protocol !== 'https:') {
      return false;
    }
    if (isFantasyHofApexHost(url.hostname)) {
      return true;
    }
    return parseLeagueSlugFromHostname(url.hostname) !== null;
  } catch {
    return false;
  }
}

/**
 * Convex Auth `callbacks.redirect`: SITE_URL-relative + absolute League/apex fantasyhof hosts.
 * Mirrors shared `resolveOAuthRedirectTo`.
 */
export function resolveOAuthRedirectTo(siteUrl: string, redirectTo: string): string {
  const baseUrl = siteUrl.replace(/\/$/, '');
  if (redirectTo.startsWith('?') || (redirectTo.startsWith('/') && !redirectTo.startsWith('//'))) {
    return `${baseUrl}${redirectTo}`;
  }
  if (redirectTo.startsWith(baseUrl)) {
    const after = redirectTo[baseUrl.length];
    if (after === undefined || after === '?' || after === '/') {
      return redirectTo;
    }
  }
  if (isAllowedAbsoluteFantasyHofRedirect(redirectTo)) {
    return redirectTo;
  }
  throw new Error(`Invalid \`redirectTo\` ${redirectTo} for configured SITE_URL: ${baseUrl}`);
}
