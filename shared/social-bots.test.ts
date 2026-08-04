import { describe, expect, it } from 'vitest';
import { isSocialCrawlerUserAgent, matchInviteTokenPath } from './social-bots';

describe('isSocialCrawlerUserAgent', () => {
  it('detects common preview bots', () => {
    expect(isSocialCrawlerUserAgent('facebookexternalhit/1.1')).toBe(true);
    expect(isSocialCrawlerUserAgent('Twitterbot/1.0')).toBe(true);
    expect(isSocialCrawlerUserAgent('Discordbot/2.0')).toBe(true);
    expect(isSocialCrawlerUserAgent('WhatsApp/2.0')).toBe(true);
  });

  it('rejects normal browsers', () => {
    expect(
      isSocialCrawlerUserAgent(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0'
      )
    ).toBe(false);
    expect(isSocialCrawlerUserAgent(null)).toBe(false);
  });
});

describe('matchInviteTokenPath', () => {
  it('extracts the invite token', () => {
    expect(matchInviteTokenPath('/invite/abc123')).toBe('abc123');
    expect(matchInviteTokenPath('/invite/abc123/')).toBe('abc123');
  });

  it('rejects non-invite paths', () => {
    expect(matchInviteTokenPath('/league/watch-your-mouth')).toBeNull();
    expect(matchInviteTokenPath('/invite')).toBeNull();
  });
});
