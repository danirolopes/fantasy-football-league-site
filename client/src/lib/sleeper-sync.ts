const STALE_MS = 8 * 24 * 60 * 60 * 1000;

export function isSleeperSyncStale(
  lastSuccessAt: number | null | undefined,
  now = Date.now()
): boolean {
  if (lastSuccessAt === undefined || lastSuccessAt === null) {
    return false;
  }
  return now - lastSuccessAt > STALE_MS;
}

export function formatSyncAsOf(lastSuccessAt: number): string {
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(lastSuccessAt));
}
