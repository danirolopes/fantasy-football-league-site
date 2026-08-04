import { useEffect } from 'react';

const DEFAULT_DESCRIPTION =
  'Hall of Fame do seu Fantasy — the chronicle of champions, seasons, and career archives.';

const OG_IMAGE_PATH = '/og.jpg';

type PageMetaInput = {
  /** Page-specific title segment (e.g. league name). Omitted → site prefix only. */
  title?: string;
  description?: string;
  /** Absolute or site-relative image path. Defaults to /og.png. */
  image?: string;
  /** Pathname for og:url (defaults to current location). */
  path?: string;
  /** When false, skip applying (lets a nested route own the document meta). */
  enabled?: boolean;
};

/** Product / env title prefix injected at build time (Fantasy HoF, Dev, [PR #12] Dev). */
export function getSiteTitlePrefix(): string {
  const fromEnv = import.meta.env.VITE_APP_TITLE_PREFIX?.trim();
  return fromEnv || 'Fantasy HoF';
}

export function buildSiteTitle(pageTitle?: string): string {
  const prefix = getSiteTitlePrefix();
  if (!pageTitle?.trim()) {
    return prefix;
  }
  return `${pageTitle.trim()} · ${prefix}`;
}

export function buildLeagueDescription(leagueName: string): string {
  return `${leagueName} — Hall of Fame do seu Fantasy. Champions, seasons, and career archives.`;
}

export function getDefaultDescription(): string {
  return DEFAULT_DESCRIPTION;
}

export function getDefaultOgImagePath(): string {
  return OG_IMAGE_PATH;
}

/** Dynamic OG image that paints the league (or product) title into the card. */
export function buildOgImagePath(title: string): string {
  // Vercel edge function (`api/og.tsx`). Local Vite has no /api — use the static card.
  if (import.meta.env.DEV) {
    return OG_IMAGE_PATH;
  }
  const params = new URLSearchParams({ title });
  return `/api/og?${params.toString()}`;
}

function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return origin ? `${origin}${path}` : path;
}

function upsertMeta(selector: string, attributes: Record<string, string>): void {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attributes)) {
    el.setAttribute(key, value);
  }
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/** Apply document title + description + Open Graph / Twitter tags. */
export function applyPageMeta(input: PageMetaInput = {}): void {
  const title = buildSiteTitle(input.title);
  const description = input.description?.trim() || DEFAULT_DESCRIPTION;
  const image = absoluteUrl(input.image ?? OG_IMAGE_PATH);
  const path = input.path ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const url = absoluteUrl(path);

  document.title = title;

  upsertMeta('meta[name="description"]', { name: 'description', content: description });

  upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' });
  upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'Fantasy HoF' });
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
  upsertMeta('meta[property="og:description"]', {
    property: 'og:description',
    content: description,
  });
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: image });
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url });

  upsertMeta('meta[name="twitter:card"]', {
    name: 'twitter:card',
    content: 'summary_large_image',
  });
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
  upsertMeta('meta[name="twitter:description"]', {
    name: 'twitter:description',
    content: description,
  });
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: image });

  upsertLink('canonical', url);
}

/** Keep document meta in sync with the active route / league. */
export function usePageMeta(input: PageMetaInput): void {
  const title = input.title;
  const description = input.description;
  const image = input.image;
  const path = input.path;
  const enabled = input.enabled ?? true;

  useEffect(() => {
    if (!enabled) {
      return;
    }
    applyPageMeta({ title, description, image, path });
  }, [title, description, image, path, enabled]);
}
