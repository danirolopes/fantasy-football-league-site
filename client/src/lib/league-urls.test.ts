import { describe, expect, it } from 'vitest';
import {
  FANTASY_HOF_APEX,
  isAllowedLoginRedirect,
  isLeagueHostPassthroughPath,
  parseLeagueSlugFromHostname,
} from '@/lib/league-host';
import { createLeagueHostRewrite } from '@/lib/league-host-rewrite';
import {
  apexUrl,
  inviteUrl,
  leagueOrigin,
  leaguePath,
  loginUrl,
  publicPathFromInternalLeaguePath,
} from '@/lib/league-urls';

describe('league-host', () => {
  it('parses League slugs and skips reserved labels', () => {
    expect(parseLeagueSlugFromHostname(`wyml.${FANTASY_HOF_APEX}`)).toBe('wyml');
    expect(parseLeagueSlugFromHostname(FANTASY_HOF_APEX)).toBeNull();
    expect(parseLeagueSlugFromHostname(`www.${FANTASY_HOF_APEX}`)).toBeNull();
    expect(parseLeagueSlugFromHostname(`admin.${FANTASY_HOF_APEX}`)).toBeNull();
    expect(parseLeagueSlugFromHostname('localhost')).toBeNull();
  });

  it('treats Invite and apex paths as passthrough', () => {
    expect(isLeagueHostPassthroughPath('/invite/abc')).toBe(true);
    expect(isLeagueHostPassthroughPath('/login')).toBe(true);
    expect(isLeagueHostPassthroughPath('/seasons/2024')).toBe(false);
    expect(isLeagueHostPassthroughPath('/')).toBe(false);
  });

  it('allows relative and fantasyhof absolute login redirects', () => {
    expect(isAllowedLoginRedirect('/league/wyml')).toBe(true);
    expect(isAllowedLoginRedirect('https://wyml.fantasyhof.com.br/')).toBe(true);
    expect(isAllowedLoginRedirect('https://fantasyhof.com.br/leagues')).toBe(true);
    expect(isAllowedLoginRedirect('https://evil.example/phish')).toBe(false);
    expect(isAllowedLoginRedirect('//evil.example')).toBe(false);
  });
});

describe('league-urls', () => {
  it('builds path-shaped URLs off fantasyhof hosts', () => {
    expect(leagueOrigin('wyml', 'localhost')).toBe('');
    expect(leaguePath('wyml', '/', 'localhost')).toBe('/league/wyml');
    expect(leaguePath('wyml', '/seasons/2024', 'localhost')).toBe('/league/wyml/seasons/2024');
    expect(inviteUrl('wyml', 'tok', 'localhost')).toBe('/invite/tok');
    expect(apexUrl('/leagues', 'localhost')).toBe('/leagues');
    expect(loginUrl('/league/wyml', 'localhost')).toBe('/login?redirect=%2Fleague%2Fwyml');
  });

  it('builds absolute League hosts on fantasyhof', () => {
    const host = FANTASY_HOF_APEX;
    expect(leagueOrigin('wyml', host)).toBe('https://wyml.fantasyhof.com.br');
    expect(leaguePath('wyml', '/', host)).toBe('https://wyml.fantasyhof.com.br/');
    expect(leaguePath('wyml', '/seasons/2024', host)).toBe(
      'https://wyml.fantasyhof.com.br/seasons/2024'
    );
    expect(inviteUrl('wyml', 'tok', host)).toBe('https://wyml.fantasyhof.com.br/invite/tok');
    expect(apexUrl('/leagues', host)).toBe('https://fantasyhof.com.br/leagues');
    expect(loginUrl('https://wyml.fantasyhof.com.br/', host)).toBe(
      'https://fantasyhof.com.br/login?redirect=https%3A%2F%2Fwyml.fantasyhof.com.br%2F'
    );
  });

  it('strips internal League prefix for public paths', () => {
    expect(publicPathFromInternalLeaguePath('/league/wyml', 'wyml')).toBe('/');
    expect(publicPathFromInternalLeaguePath('/league/wyml/seasons/2024', 'wyml')).toBe(
      '/seasons/2024'
    );
    expect(publicPathFromInternalLeaguePath('/league/other/seasons', 'wyml')).toBeNull();
  });
});

describe('league-host-rewrite', () => {
  const rewrite = createLeagueHostRewrite();

  function applyInput(href: string): URL {
    const result = rewrite.input!({ url: new URL(href) });
    expect(result).toBeInstanceOf(URL);
    return result as URL;
  }

  function applyOutput(href: string): URL {
    const result = rewrite.output!({ url: new URL(href) });
    expect(result).toBeInstanceOf(URL);
    return result as URL;
  }

  it('injects /league/{slug} on League hosts except Invite', () => {
    expect(applyInput('https://wyml.fantasyhof.com.br/').pathname).toBe('/league/wyml/');
    expect(applyInput('https://wyml.fantasyhof.com.br/seasons/2024').pathname).toBe(
      '/league/wyml/seasons/2024'
    );
    expect(applyInput('https://wyml.fantasyhof.com.br/invite/tok').pathname).toBe('/invite/tok');
    expect(applyInput('https://fantasyhof.com.br/league/wyml').pathname).toBe('/league/wyml');
  });

  it('outputs League hostname from internal paths', () => {
    const out = applyOutput('https://fantasyhof.com.br/league/wyml/seasons/2024');
    expect(out.hostname).toBe('wyml.fantasyhof.com.br');
    expect(out.pathname).toBe('/seasons/2024');
  });
});
