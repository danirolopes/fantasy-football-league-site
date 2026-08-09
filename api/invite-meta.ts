/**
 * Invite-link Open Graph HTML for social crawlers.
 * Self-contained (no local file imports) so Vercel Node cannot miss /var/task siblings.
 * Pure helpers also live in api/_lib/og-meta.ts for Vite/client — keep wording in sync.
 */
import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';

export const config = {
  runtime: 'nodejs',
};

const DEFAULT_OG_DESCRIPTION =
  'Hall of Fame do seu Fantasy — the chronicle of champions, seasons, and career archives.';
const DEFAULT_OG_IMAGE_PATH = '/og.jpg';
const SITE_BRAND = 'Fantasy HoF';
const FANTASY_HOF_APEX = 'fantasyhof.com.br';
const RESERVED_LEAGUE_LABELS = new Set(['www', 'app', 'api', 'admin', 'auth', 'mail', 'static']);

/** Replaced by script/write-convex-runtime-url.mjs during deploy:vercel. */
const BAKED_CONVEX_URL = /*__CONVEX_URL__*/ '';

function resolveConvexUrl(): string {
  const fromEnv = process.env.VITE_CONVEX_URL?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  if (BAKED_CONVEX_URL.trim()) {
    return BAKED_CONVEX_URL.trim();
  }
  throw new Error('VITE_CONVEX_URL is not configured for invite OG meta');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function absoluteUrl(origin: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const base = origin.replace(/\/$/, '');
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${path}`;
}

function buildSiteTitle(pageTitle: string | undefined, sitePrefix: string): string {
  if (!pageTitle?.trim()) {
    return sitePrefix;
  }
  return `${pageTitle.trim()} · ${sitePrefix}`;
}

function buildInviteDescription(leagueName: string, motto?: string | null): string {
  const trimmed = motto?.trim();
  if (trimmed) {
    return trimmed;
  }
  return `${leagueName} — Hall of Fame do seu Fantasy. Champions, seasons, and career archives.`;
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

function renderInviteOgHtml(input: {
  title: string;
  description: string;
  imageUrl: string;
  pageUrl: string;
}): string {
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

function renderInvitePreviewOgHtml(args: {
  preview: { leagueName: string; motto?: string | null } | null;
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
  const imagePath = `/api/og?${new URLSearchParams({ title: args.preview.leagueName }).toString()}`;

  return renderInviteOgHtml({
    title,
    description,
    imageUrl: absoluteUrl(origin, imagePath),
    pageUrl,
  });
}

async function fetchInviteOgHtml(args: {
  convexUrl: string;
  token: string;
  origin: string;
  pagePath: string;
  leagueSlug?: string | null;
}): Promise<string> {
  const client = new ConvexHttpClient(args.convexUrl);
  let preview: { leagueName: string; motto?: string | null } | null = null;

  if (args.leagueSlug) {
    preview = (await client.query(anyApi.inviteLinks.getLeagueOgPreview, {
      leagueSlug: args.leagueSlug,
    })) as { leagueName: string; motto?: string | null } | null;
  }

  if (!preview && args.token) {
    preview = (await client.query(anyApi.inviteLinks.getInvitePreview, {
      token: args.token,
    })) as { leagueName: string; motto?: string | null } | null;
  }

  return renderInvitePreviewOgHtml({
    preview,
    origin: args.origin,
    pagePath: args.pagePath,
  });
}

function requestOrigin(req: Request): string {
  const url = new URL(req.url);
  const forwardedHost = req.headers.get('x-forwarded-host');
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedHost) {
    const proto = forwardedProto?.split(',')[0]?.trim() || 'https';
    return `${proto}://${forwardedHost.split(',')[0]?.trim()}`;
  }
  return url.origin;
}

function requestHostname(req: Request): string {
  const forwardedHost = req.headers.get('x-forwarded-host');
  if (forwardedHost) {
    return forwardedHost.split(',')[0]?.trim().split(':')[0] ?? '';
  }
  return new URL(req.url).hostname;
}

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const token = url.searchParams.get('token')?.trim() ?? '';
  const leagueSlugParam = url.searchParams.get('leagueSlug')?.trim() ?? '';
  const hostSlug = parseLeagueSlugFromHostname(requestHostname(req));
  const leagueSlug = leagueSlugParam || hostSlug || null;
  const origin = requestOrigin(req);
  const pagePath = token ? `/invite/${token}` : '/';

  let html: string;
  try {
    if (!token && !leagueSlug) {
      html = renderInvitePreviewOgHtml({
        preview: null,
        origin,
        pagePath,
      });
    } else {
      html = await fetchInviteOgHtml({
        convexUrl: resolveConvexUrl(),
        token,
        origin,
        pagePath,
        leagueSlug,
      });
    }
  } catch (error) {
    console.error('[invite-meta] failed to build OG HTML', error);
    html = renderInvitePreviewOgHtml({
      preview: null,
      origin,
      pagePath,
    });
  }

  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
