/** Canonical apex product host (production Fantasy HoF). */
export const FANTASY_HOF_APEX = 'fantasyhof.com.br';

/** Subdomain labels that must never resolve as League slugs. */
export const RESERVED_LEAGUE_LABELS = new Set([
  'www',
  'app',
  'api',
  'admin',
  'auth',
  'mail',
  'static',
]);

/** True on `fantasyhof.com.br` or any `*.fantasyhof.com.br` (incl. reserved). */
export function isFantasyHofHost(hostname: string): boolean {
  return hostname === FANTASY_HOF_APEX || hostname.endsWith(`.${FANTASY_HOF_APEX}`);
}

/** Apex (or www) only — not a League subdomain. */
export function isFantasyHofApexHost(hostname: string): boolean {
  return hostname === FANTASY_HOF_APEX || hostname === `www.${FANTASY_HOF_APEX}`;
}

/** League slug from hostname, or null for apex / reserved / non-product hosts. */
export function parseLeagueSlugFromHostname(hostname: string): string | null {
  if (!hostname.endsWith(`.${FANTASY_HOF_APEX}`)) {
    return null;
  }
  const sub = hostname.slice(0, -(FANTASY_HOF_APEX.length + 1));
  if (!sub || sub.includes('.') || RESERVED_LEAGUE_LABELS.has(sub)) {
    return null;
  }
  return sub;
}

/** Absolute Invite URL on the League host (always fantasyhof shape). */
export function absoluteInviteUrl(leagueSlug: string, token: string): string {
  return `https://${leagueSlug}.${FANTASY_HOF_APEX}/invite/${token}`;
}

/** Allow relative app paths or absolute https URLs on fantasyhof apex / League hosts. */
export function isAllowedLoginRedirect(redirect: string): boolean {
  if (redirect.startsWith('/') && !redirect.startsWith('//')) {
    return true;
  }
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
 * Resolve OAuth / magic-link `redirectTo` the way Convex Auth’s default does for
 * `SITE_URL`, plus absolute `https://*.fantasyhof.com.br/…` League returns.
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
  if (isAllowedLoginRedirect(redirectTo) && !redirectTo.startsWith('/')) {
    return redirectTo;
  }
  throw new Error(`Invalid \`redirectTo\` ${redirectTo} for configured SITE_URL: ${baseUrl}`);
}
