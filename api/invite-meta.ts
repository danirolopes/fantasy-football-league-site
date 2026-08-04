import { fetchInviteOgHtml } from '../shared/invite-og-fetch';
import { renderInvitePreviewOgHtml } from '../shared/og-meta';
import { CONVEX_URL as BAKED_CONVEX_URL } from './_generated/convexUrl';

export const config = {
  runtime: 'nodejs',
};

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

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const token = url.searchParams.get('token')?.trim() ?? '';
  const origin = requestOrigin(req);
  const pagePath = token ? `/invite/${token}` : '/';

  let html: string;
  try {
    if (!token) {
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
