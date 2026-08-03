const PREFIX = 'fantasy-hof:claim-skip:';

export function isClaimSkippedForSession(leagueSlug: string): boolean {
  try {
    return sessionStorage.getItem(`${PREFIX}${leagueSlug}`) === '1';
  } catch {
    return false;
  }
}

export function skipClaimForSession(leagueSlug: string): void {
  try {
    sessionStorage.setItem(`${PREFIX}${leagueSlug}`, '1');
  } catch {
    // Private mode / blocked storage — modal may reappear; Claim still optional.
  }
}
