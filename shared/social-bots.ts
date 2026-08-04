/** User-Agent substrings for common link-preview crawlers. */
const SOCIAL_BOT_UA_SNIPPETS = [
  'facebookexternalhit',
  'Facebot',
  'Twitterbot',
  'LinkedInBot',
  'Slackbot',
  'Slack-ImgProxy',
  'Discordbot',
  'TelegramBot',
  'WhatsApp',
  'Applebot',
  'facebookcatalog',
  'Meta-ExternalAgent',
  'meta-externalagent',
  'Pinterest',
  'redditbot',
  'Embedly',
  'Quora Link Preview',
  'Showyoubot',
  'outbrain',
  'vkShare',
  'W3C_Validator',
  'bingbot',
  'Googlebot',
  'Baiduspider',
  'Yahoo! Slurp',
  'DuckDuckBot',
  'SkypeUriPreview',
  'Iframely',
  'OpenGraphCheck',
] as const;

export function isSocialCrawlerUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) {
    return false;
  }
  return SOCIAL_BOT_UA_SNIPPETS.some((snippet) => userAgent.includes(snippet));
}

const INVITE_PATH_RE = /^\/invite\/([^/]+)\/?$/;

export function matchInviteTokenPath(pathname: string): string | null {
  const match = INVITE_PATH_RE.exec(pathname);
  return match?.[1] ?? null;
}
