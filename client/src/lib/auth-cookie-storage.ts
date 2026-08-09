import type { TokenStorage } from '@convex-dev/auth/react';
import { FANTASY_HOF_APEX, isFantasyHofHost } from '@/lib/league-host';

/** ~400 days — within Chrome’s persistent-cookie ceiling. */
const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;

function readCookie(name: string): string | null {
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split('; ');
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}

function writeCookie(name: string, value: string, maxAgeSeconds: number): void {
  const encodedName = encodeURIComponent(name);
  const encodedValue = encodeURIComponent(value);
  document.cookie = [
    `${encodedName}=${encodedValue}`,
    `Domain=${FANTASY_HOF_APEX}`,
    'Path=/',
    'Secure',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ].join('; ');
}

/**
 * Cross-subdomain Convex Auth token store for production fantasyhof hosts.
 * Tokens stay JS-readable (no HttpOnly) so the Convex WebSocket can auth.
 * Do not use `__Host-` — that prefix forbids `Domain`.
 */
export function createFantasyHofCookieStorage(): TokenStorage {
  return {
    getItem(key) {
      return readCookie(key);
    },
    setItem(key, value) {
      writeCookie(key, value, AUTH_COOKIE_MAX_AGE_SECONDS);
    },
    removeItem(key) {
      writeCookie(key, '', 0);
    },
  };
}

/** Cookie storage on fantasyhof; `undefined` keeps Convex Auth’s default `localStorage` locally. */
export function fantasyHofAuthStorage(): TokenStorage | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  if (!isFantasyHofHost(window.location.hostname)) {
    return undefined;
  }
  return createFantasyHofCookieStorage();
}
