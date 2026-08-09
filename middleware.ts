import { next, rewrite } from '@vercel/functions';
import { parseLeagueSlugFromHostname } from './shared/league-host';
import { isSocialCrawlerUserAgent, matchInviteTokenPath } from './shared/social-bots';

export const config = {
  matcher: ['/invite/:token*'],
};

export default function middleware(request: Request): Response {
  const url = new URL(request.url);
  const token = matchInviteTokenPath(url.pathname);
  if (!token || !isSocialCrawlerUserAgent(request.headers.get('user-agent'))) {
    return next();
  }

  const metaUrl = new URL('/api/invite-meta', url.origin);
  metaUrl.searchParams.set('token', token);
  const leagueSlug = parseLeagueSlugFromHostname(url.hostname);
  if (leagueSlug) {
    metaUrl.searchParams.set('leagueSlug', leagueSlug);
  }
  return rewrite(metaUrl);
}
