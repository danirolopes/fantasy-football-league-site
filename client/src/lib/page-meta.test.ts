import { describe, expect, it } from 'vitest';
import {
  buildLeagueDescription,
  buildOgImagePath,
  buildSiteTitle,
  getDefaultDescription,
} from './page-meta';

describe('buildSiteTitle', () => {
  it('returns the site prefix alone when no page title is given', () => {
    expect(buildSiteTitle()).toBeTruthy();
    expect(buildSiteTitle(undefined)).toEqual(buildSiteTitle(''));
  });

  it('prefixes the league name before the site brand', () => {
    const title = buildSiteTitle('Watch Your Mouth');
    expect(title.startsWith('Watch Your Mouth · ')).toBe(true);
  });
});

describe('buildLeagueDescription', () => {
  it('includes the league name and product pitch', () => {
    expect(buildLeagueDescription('Watch Your Mouth')).toContain('Watch Your Mouth');
    expect(buildLeagueDescription('Watch Your Mouth')).toContain('Hall of Fame do seu Fantasy');
  });
});

describe('buildOgImagePath', () => {
  it('uses the static OG asset in development', () => {
    expect(buildOgImagePath('Watch Your Mouth')).toBe('/og.jpg');
  });
});

describe('getDefaultDescription', () => {
  it('mentions the product pitch', () => {
    expect(getDefaultDescription()).toContain('Hall of Fame do seu Fantasy');
  });
});
