import { describe, expect, it } from 'vitest';
import {
  FANTASY_HOF_APEX,
  absoluteInviteUrl,
  isAllowedLoginRedirect,
  isFantasyHofApexHost,
  isFantasyHofHost,
  parseLeagueSlugFromHostname,
  resolveOAuthRedirectTo,
} from './league-host';

describe('shared/league-host', () => {
  it('parses League slugs and skips reserved labels', () => {
    expect(parseLeagueSlugFromHostname(`wyml.${FANTASY_HOF_APEX}`)).toBe('wyml');
    expect(parseLeagueSlugFromHostname(FANTASY_HOF_APEX)).toBeNull();
    expect(parseLeagueSlugFromHostname(`www.${FANTASY_HOF_APEX}`)).toBeNull();
    expect(parseLeagueSlugFromHostname(`admin.${FANTASY_HOF_APEX}`)).toBeNull();
    expect(parseLeagueSlugFromHostname('localhost')).toBeNull();
  });

  it('detects fantasyhof hosts', () => {
    expect(isFantasyHofHost(FANTASY_HOF_APEX)).toBe(true);
    expect(isFantasyHofHost(`wyml.${FANTASY_HOF_APEX}`)).toBe(true);
    expect(isFantasyHofApexHost(FANTASY_HOF_APEX)).toBe(true);
    expect(isFantasyHofApexHost(`wyml.${FANTASY_HOF_APEX}`)).toBe(false);
    expect(isFantasyHofHost('localhost')).toBe(false);
  });

  it('builds absolute Invite URLs', () => {
    expect(absoluteInviteUrl('wyml', 'tok')).toBe('https://wyml.fantasyhof.com.br/invite/tok');
  });

  it('allows relative and fantasyhof absolute login redirects', () => {
    expect(isAllowedLoginRedirect('/league/wyml')).toBe(true);
    expect(isAllowedLoginRedirect('https://wyml.fantasyhof.com.br/')).toBe(true);
    expect(isAllowedLoginRedirect('https://fantasyhof.com.br/leagues')).toBe(true);
    expect(isAllowedLoginRedirect('https://evil.example/phish')).toBe(false);
    expect(isAllowedLoginRedirect('//evil.example')).toBe(false);
  });

  it('resolves OAuth redirectTo for SITE_URL and League hosts', () => {
    const site = 'https://fantasyhof.com.br';
    expect(resolveOAuthRedirectTo(site, '/login')).toBe('https://fantasyhof.com.br/login');
    expect(resolveOAuthRedirectTo(site, 'https://fantasyhof.com.br/leagues')).toBe(
      'https://fantasyhof.com.br/leagues'
    );
    expect(resolveOAuthRedirectTo(site, 'https://wyml.fantasyhof.com.br/invite/tok')).toBe(
      'https://wyml.fantasyhof.com.br/invite/tok'
    );
    expect(() => resolveOAuthRedirectTo(site, 'https://evil.example/phish')).toThrow(
      /Invalid `redirectTo`/
    );
    expect(() => resolveOAuthRedirectTo(site, '//evil.example')).toThrow(/Invalid `redirectTo`/);
  });
});
