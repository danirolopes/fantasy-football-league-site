const STORAGE_KEY = 'fantasy-hof:last-visited-league';

export function getLastVisitedLeagueSlug(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setLastVisitedLeagueSlug(slug: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, slug);
  } catch {
    // ignore quota / private mode
  }
}
