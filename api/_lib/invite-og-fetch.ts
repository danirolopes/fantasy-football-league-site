import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import { renderInvitePreviewOgHtml, type InvitePreviewLike } from './og-meta.js';

type InvitePreviewResult = InvitePreviewLike & {
  leagueSlug: string;
  visibility: 'public' | 'private';
};

/**
 * Fetch invite preview via Convex HTTP and render crawler HTML.
 * Uses `anyApi` so this module stays usable from Vite config / API without a hard
 * dependency on generated path shape at compile time of the bundler entry.
 */
export async function fetchInviteOgHtml(args: {
  convexUrl: string;
  token: string;
  origin: string;
  pagePath: string;
  sitePrefix?: string;
}): Promise<string> {
  const client = new ConvexHttpClient(args.convexUrl);
  const preview = (await client.query(anyApi.inviteLinks.getInvitePreview, {
    token: args.token,
  })) as InvitePreviewResult | null;

  return renderInvitePreviewOgHtml({
    preview,
    origin: args.origin,
    pagePath: args.pagePath,
    sitePrefix: args.sitePrefix,
  });
}
