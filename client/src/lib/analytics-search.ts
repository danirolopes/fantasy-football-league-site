export type AnalyticsProviderFilter = 'all' | 'nfl_fantasy' | 'sleeper';

export type AnalyticsSearch = {
  /** Omitted means All (keeps Owner/analytics Links free of required search). */
  provider?: AnalyticsProviderFilter;
};

export function validateAnalyticsSearch(search: Record<string, unknown>): AnalyticsSearch {
  const raw = search.provider;
  if (raw === 'nfl_fantasy' || raw === 'sleeper' || raw === 'all') {
    return { provider: raw };
  }
  return {};
}

export function resolveProviderFilter(search: AnalyticsSearch): AnalyticsProviderFilter {
  return search.provider ?? 'all';
}

export function providerFilterLabel(filter: AnalyticsProviderFilter): string {
  switch (filter) {
    case 'all':
      return 'All';
    case 'nfl_fantasy':
      return 'NFL Fantasy';
    case 'sleeper':
      return 'Sleeper';
    default: {
      const _exhaustive: never = filter;
      return _exhaustive;
    }
  }
}

export function formatWinPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatRecord(wins: number, losses: number, ties: number): string {
  return ties > 0 ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`;
}

export function formatScore(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

/** Season/career/all-time PF·PA — rounded, locale thousand separators, no decimals. */
export function formatAggregatedPoints(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatLuck(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return rounded > 0 ? `+${rounded.toFixed(2)}` : rounded.toFixed(2);
}
