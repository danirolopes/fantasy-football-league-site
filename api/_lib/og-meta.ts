/** Pure Open Graph helpers — safe for browser, Node, and Edge (no DOM / Vite env). */

export const DEFAULT_OG_DESCRIPTION =
  'Hall of Fame do seu Fantasy — the chronicle of champions, seasons, and career archives.';

export const DEFAULT_OG_IMAGE_PATH = '/og.jpg';

export const SITE_BRAND = 'Fantasy HoF';

export function buildSiteTitle(pageTitle?: string, sitePrefix: string = SITE_BRAND): string {
  if (!pageTitle?.trim()) {
    return sitePrefix;
  }
  return `${pageTitle.trim()} · ${sitePrefix}`;
}

export function buildLeagueDescription(leagueName: string): string {
  return `${leagueName} — Hall of Fame do seu Fantasy. Champions, seasons, and career archives.`;
}

/** Prefer League motto; otherwise the standard league pitch. */
export function buildInviteDescription(leagueName: string, motto?: string | null): string {
  const trimmed = motto?.trim();
  if (trimmed) {
    return trimmed;
  }
  return buildLeagueDescription(leagueName);
}

/** Dynamic OG image path (Vercel `api/og`). */
export function buildOgImageApiPath(title: string): string {
  const params = new URLSearchParams({ title });
  return `/api/og?${params.toString()}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function absoluteUrl(origin: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const base = origin.replace(/\/$/, '');
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${path}`;
}

export type InviteOgHtmlInput = {
  title: string;
  description: string;
  imageUrl: string;
  pageUrl: string;
};

/** Minimal HTML document with Open Graph / Twitter tags for social crawlers. */
export function renderInviteOgHtml(input: InviteOgHtmlInput): string {
  const title = escapeHtml(input.title);
  const description = escapeHtml(input.description);
  const imageUrl = escapeHtml(input.imageUrl);
  const pageUrl = escapeHtml(input.pageUrl);

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeHtml(SITE_BRAND)}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta property="og:url" content="${pageUrl}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${imageUrl}" />
    <link rel="canonical" href="${pageUrl}" />
  </head>
  <body>
    <p>${title}</p>
    <p>${description}</p>
  </body>
</html>
`;
}

export type InvitePreviewLike = {
  leagueName: string;
  motto?: string | null;
};

/** Build OG HTML for a valid invite preview (or product fallback when preview is null). */
export function renderInvitePreviewOgHtml(args: {
  preview: InvitePreviewLike | null;
  origin: string;
  pagePath: string;
  sitePrefix?: string;
}): string {
  const origin = args.origin.replace(/\/$/, '');
  const pageUrl = absoluteUrl(origin, args.pagePath);
  const sitePrefix = args.sitePrefix ?? SITE_BRAND;

  if (!args.preview) {
    return renderInviteOgHtml({
      title: sitePrefix,
      description: DEFAULT_OG_DESCRIPTION,
      imageUrl: absoluteUrl(origin, DEFAULT_OG_IMAGE_PATH),
      pageUrl,
    });
  }

  const title = buildSiteTitle(args.preview.leagueName, sitePrefix);
  const description = buildInviteDescription(args.preview.leagueName, args.preview.motto);
  const imageUrl = absoluteUrl(origin, buildOgImageApiPath(args.preview.leagueName));

  return renderInviteOgHtml({
    title,
    description,
    imageUrl,
    pageUrl,
  });
}
