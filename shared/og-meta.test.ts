import { describe, expect, it } from 'vitest';
import {
  buildInviteDescription,
  buildLeagueDescription,
  buildOgImageApiPath,
  buildSiteTitle,
  escapeHtml,
  renderInviteOgHtml,
  renderInvitePreviewOgHtml,
} from './og-meta';

describe('buildSiteTitle', () => {
  it('returns the site brand alone when no page title is given', () => {
    expect(buildSiteTitle()).toBe('Fantasy HoF');
    expect(buildSiteTitle(undefined)).toBe('Fantasy HoF');
  });

  it('prefixes the league name before the site brand', () => {
    expect(buildSiteTitle('Watch Your Mouth')).toBe('Watch Your Mouth · Fantasy HoF');
  });
});

describe('buildInviteDescription', () => {
  it('uses motto when present', () => {
    expect(buildInviteDescription('Watch Your Mouth', 'Tradição pesa.')).toBe('Tradição pesa.');
  });

  it('falls back to the league pitch', () => {
    expect(buildInviteDescription('Watch Your Mouth', null)).toBe(
      buildLeagueDescription('Watch Your Mouth')
    );
  });
});

describe('renderInviteOgHtml', () => {
  it('includes escaped title, description, and absolute og:image with /api/og', () => {
    const html = renderInviteOgHtml({
      title: 'Watch Your Mouth · Fantasy HoF',
      description: 'Tradição pesa.',
      imageUrl: 'https://example.com/api/og?title=Watch+Your+Mouth',
      pageUrl: 'https://example.com/invite/abc',
    });

    expect(html).toContain('property="og:title" content="Watch Your Mouth · Fantasy HoF"');
    expect(html).toContain('property="og:description" content="Tradição pesa."');
    expect(html).toContain(
      'property="og:image" content="https://example.com/api/og?title=Watch+Your+Mouth"'
    );
    expect(html).toContain('/api/og?title=');
  });

  it('escapes HTML in meta content', () => {
    const html = renderInviteOgHtml({
      title: 'A <B> & "C"',
      description: 'x',
      imageUrl: 'https://example.com/og.jpg',
      pageUrl: 'https://example.com/',
    });
    expect(html).toContain(escapeHtml('A <B> & "C"'));
    expect(html).not.toContain('content="A <B>');
  });
});

describe('renderInvitePreviewOgHtml', () => {
  it('builds league-specific OG tags including dynamic image path', () => {
    const html = renderInvitePreviewOgHtml({
      preview: { leagueName: 'Watch Your Mouth', motto: 'Tradição pesa.' },
      origin: 'https://example.com',
      pagePath: '/invite/tok123',
    });

    expect(html).toContain('Watch Your Mouth · Fantasy HoF');
    expect(html).toContain('Tradição pesa.');
    expect(html).toContain(buildOgImageApiPath('Watch Your Mouth'));
    expect(html).toContain('https://example.com/invite/tok123');
  });

  it('falls back to product defaults when preview is null', () => {
    const html = renderInvitePreviewOgHtml({
      preview: null,
      origin: 'https://example.com',
      pagePath: '/invite/bad',
    });
    expect(html).toContain('content="Fantasy HoF"');
    expect(html).toContain('/og.jpg');
  });
});
