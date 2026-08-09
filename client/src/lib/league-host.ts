import {
  FANTASY_HOF_APEX,
  RESERVED_LEAGUE_LABELS,
  absoluteInviteUrl,
  isAllowedLoginRedirect,
  isFantasyHofApexHost as isFantasyHofApexHostName,
  isFantasyHofHost as isFantasyHofHostName,
  parseLeagueSlugFromHostname,
} from '@shared/league-host';

export {
  FANTASY_HOF_APEX,
  RESERVED_LEAGUE_LABELS,
  absoluteInviteUrl,
  isAllowedLoginRedirect,
  parseLeagueSlugFromHostname,
};

/**
 * Paths that stay apex-shaped even when requested on a League host.
 * `/invite/…` is the Invite exception (no `/league/{slug}` inject).
 */
export const LEAGUE_HOST_PASSTHROUGH_PREFIXES = [
  '/invite',
  '/login',
  '/leagues',
  '/accept-invitation',
  '/admin',
  '/api',
  '/_convex',
  '/_dashboard',
  '/google-emulate',
  '/resend-emulate',
] as const;

function getWindowHostname(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return window.location.hostname;
}

/** True on `fantasyhof.com.br` or any `*.fantasyhof.com.br` (incl. reserved). */
export function isFantasyHofHost(hostname = getWindowHostname()): boolean {
  return isFantasyHofHostName(hostname);
}

/** Apex (or www) only — not a League subdomain. */
export function isFantasyHofApexHost(hostname = getWindowHostname()): boolean {
  return isFantasyHofApexHostName(hostname);
}

/**
 * When true, public League/Invite/apex URLs use absolute fantasyhof hosts.
 * Local, preview, and non-product hosts stay path-based.
 */
export function usesLeagueHosts(hostname = getWindowHostname()): boolean {
  return isFantasyHofHost(hostname);
}

export function isLeagueHostPassthroughPath(pathname: string): boolean {
  return LEAGUE_HOST_PASSTHROUGH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
