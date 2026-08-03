const STALE_MS = 8 * 24 * 60 * 60 * 1000;

/** Tue ~6am ET — DST-safe via America/New_York. */
export function isTuesdaySixAmEastern(now: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: 'numeric',
    hour12: false,
  }).formatToParts(now);
  const weekday = parts.find((part) => part.type === 'weekday')?.value;
  const hourRaw = parts.find((part) => part.type === 'hour')?.value;
  const hour = hourRaw === '24' ? 0 : Number(hourRaw);
  return weekday === 'Tue' && hour === 6;
}

export function isSleeperSyncStale(
  lastSuccessAt: number | null | undefined,
  now = Date.now()
): boolean {
  if (lastSuccessAt === undefined || lastSuccessAt === null) {
    return false;
  }
  return now - lastSuccessAt > STALE_MS;
}

export { STALE_MS };
