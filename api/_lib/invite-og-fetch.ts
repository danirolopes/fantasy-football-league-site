import { ConvexHttpClient } from 'convex/browser';
import { anyApi } from 'convex/server';
import { renderInvitePreviewOgHtml, type InvitePreviewLike } from './og-meta.js';

type InvitePreviewResult = InvitePreviewLike & {
  leagueSlug: string;
  visibility: 'public' | 'private';
};

/**
 * Fetch invite preview via Convex HTTP and render crawler HTML.
 * Prefer League slug from Host when present; fall back to token lookup.
 */
export async function fetchInviteOgHtml(args: {
  convexUrl: string;
  token: string;
  origin: string;
  pagePath: string;
  leagueSlug?: string | null;
  sitePrefix?: string;
}): Promise<string> {
  const client = new ConvexHttpClient(args.convexUrl);
  let preview: InvitePreviewResult | null = null;

  if (args.leagueSlug) {
    preview = (await client.query(anyApi.inviteLinks.getLeagueOgPreview, {
      leagueSlug: args.leagueSlug,
    })) as InvitePreviewResult | null;
  }

  if (!preview && args.token) {
    preview = (await client.query(anyApi.inviteLinks.getInvitePreview, {
      token: args.token,
    })) as InvitePreviewResult | null;
  }

  return renderInvitePreviewOgHtml({
    preview,
    origin: args.origin,
    pagePath: args.pagePath,
    sitePrefix: args.sitePrefix,
  });
}
