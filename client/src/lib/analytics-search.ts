export type AnalyticsProvider = 'nfl_fantasy' | 'sleeper' | 'espn';

export type AnalyticsProviderFilter = 'all' | AnalyticsProvider;

/** Filter chips: All + only Providers that appear on this League. */
export function providerFilterOptions(providers: AnalyticsProvider[]): AnalyticsProviderFilter[] {
  return ['all', ...providers];
}

/** Latest-Season Owners only vs full archive participants. */
export type AnalyticsOwnerScope = 'active' | 'all_time';

export type AnalyticsSearch = {
  /** Omitted means All (keeps Owner/analytics Links free of required search). */
  provider?: AnalyticsProviderFilter;
  /** Omitted means Active. */
  scope?: AnalyticsOwnerScope;
};

export function validateAnalyticsSearch(search: Record<string, unknown>): AnalyticsSearch {
  const result: AnalyticsSearch = {};
  const provider = search.provider;
  if (
    provider === 'nfl_fantasy' ||
    provider === 'sleeper' ||
    provider === 'espn' ||
    provider === 'all'
  ) {
    result.provider = provider;
  }
  if (search.scope === 'active' || search.scope === 'all_time') {
    result.scope = search.scope;
  }
  return result;
}

export function resolveProviderFilter(search: AnalyticsSearch): AnalyticsProviderFilter {
  return search.provider ?? 'all';
}

/** Default active — latest-Season Owners. */
export function resolveOwnerScope(search: AnalyticsSearch): AnalyticsOwnerScope {
  return search.scope ?? 'active';
}

export function providerFilterLabel(filter: AnalyticsProviderFilter): string {
  switch (filter) {
    case 'all':
      return 'All';
    case 'nfl_fantasy':
      return 'NFL Fantasy';
    case 'sleeper':
      return 'Sleeper';
    case 'espn':
      return 'ESPN';
    default: {
      const _exhaustive: never = filter;
      return _exhaustive;
    }
  }
}

export function ownerScopeLabel(scope: AnalyticsOwnerScope): string {
  switch (scope) {
    case 'active':
      return 'Active';
    case 'all_time':
      return 'All-time';
    default: {
      const _exhaustive: never = scope;
      return _exhaustive;
    }
  }
}

export function formatWinPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

/** Locale-aware ordinal place: 1st / 2º / … */
export function formatOrdinal(value: number, locale: string): string {
  const language = locale.toLowerCase().split('-')[0] ?? 'en';
  if (language === 'pt') {
    return `${value}º`;
  }

  const category = new Intl.PluralRules('en', { type: 'ordinal' }).select(value);
  switch (category) {
    case 'one':
      return `${value}st`;
    case 'two':
      return `${value}nd`;
    case 'few':
      return `${value}rd`;
    case 'zero':
    case 'many':
    case 'other':
      return `${value}th`;
    default: {
      const _exhaustive: never = category;
      return _exhaustive;
    }
  }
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

/** Expected wins for a Season (same precision as luck). */
export function formatExpectedWins(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return rounded.toFixed(2);
}

/** Positive = lucky (green), negative = unlucky (red), near-zero = muted. */
export function luckTone(value: number): 'lucky' | 'unlucky' | 'neutral' {
  const rounded = Math.round(value * 100) / 100;
  if (rounded > 0) {
    return 'lucky';
  }
  if (rounded < 0) {
    return 'unlucky';
  }
  return 'neutral';
}
