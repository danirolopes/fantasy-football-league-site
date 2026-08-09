import { FANTASY_HOF_APEX, usesLeagueHosts } from '@/lib/league-host';

function normalizePath(path = '/'): string {
  if (!path || path === '/') {
    return '/';
  }
  return path.startsWith('/') ? path : `/${path}`;
}

function joinOriginAndPath(origin: string, path: string): string {
  const normalized = normalizePath(path);
  if (normalized === '/') {
    return `${origin}/`;
  }
  return `${origin}${normalized}`;
}

/** `https://{slug}.fantasyhof.com.br` in host mode; empty string in path mode. */
export function leagueOrigin(leagueSlug: string, hostname?: string): string {
  if (!usesLeagueHosts(hostname)) {
    return '';
  }
  return `https://${leagueSlug}.${FANTASY_HOF_APEX}`;
}

/**
 * Public League archive URL.
 * Host mode: `https://{slug}.fantasyhof.com.br{path}` (path has no `/league/:slug`).
 * Path mode: `/league/{slug}{path}`.
 */
export function leaguePath(leagueSlug: string, path = '/', hostname?: string): string {
  const normalized = normalizePath(path);
  if (usesLeagueHosts(hostname)) {
    return joinOriginAndPath(leagueOrigin(leagueSlug, hostname), normalized);
  }
  if (normalized === '/') {
    return `/league/${leagueSlug}`;
  }
  return `/league/${leagueSlug}${normalized}`;
}

/** Alias for {@link leaguePath} — preferred name at call sites that mean “full League URL”. */
export function leagueUrl(leagueSlug: string, path = '/', hostname?: string): string {
  return leaguePath(leagueSlug, path, hostname);
}

/**
 * Public Invite URL.
 * Host mode: absolute on the League host; path mode: `/invite/{token}`.
 */
export function inviteUrl(leagueSlug: string, token: string, hostname?: string): string {
  if (usesLeagueHosts(hostname)) {
    return `${leagueOrigin(leagueSlug, hostname)}/invite/${token}`;
  }
  return `/invite/${token}`;
}

/** Apex (product) URL — host mode absolute on fantasyhof.com.br; else path-shaped. */
export function apexUrl(path = '/', hostname?: string): string {
  const normalized = normalizePath(path);
  if (usesLeagueHosts(hostname)) {
    return joinOriginAndPath(`https://${FANTASY_HOF_APEX}`, normalized);
  }
  return normalized === '/' ? '/' : normalized;
}

/** Apex login URL with optional return URL (absolute League/Invite URL in host mode). */
export function loginUrl(redirectTo?: string, hostname?: string): string {
  const base = apexUrl('/login', hostname);
  if (!redirectTo) {
    return base;
  }
  const join = base.includes('?') ? '&' : '?';
  return `${base}${join}redirect=${encodeURIComponent(redirectTo)}`;
}

/**
 * Strip `/league/{slug}` from an internal router pathname for public League-host paths.
 * Returns null when the path is not under that League.
 */
export function publicPathFromInternalLeaguePath(
  internalPathname: string,
  leagueSlug: string
): string | null {
  const prefix = `/league/${leagueSlug}`;
  if (internalPathname === prefix || internalPathname === `${prefix}/`) {
    return '/';
  }
  if (internalPathname.startsWith(`${prefix}/`)) {
    return internalPathname.slice(prefix.length) || '/';
  }
  return null;
}
