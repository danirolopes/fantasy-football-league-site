export type ArchiveProvider = 'nfl_fantasy' | 'sleeper' | 'espn';

export function providerEraLabel(provider: ArchiveProvider): string {
  switch (provider) {
    case 'nfl_fantasy':
      return 'NFL Fantasy era';
    case 'sleeper':
      return 'Sleeper era';
    case 'espn':
      return 'ESPN era';
    default: {
      const _exhaustive: never = provider;
      return _exhaustive;
    }
  }
}

/** Insert era divider markers wherever provider changes (newest → oldest lists). */
export function withEraDividers<T extends { year: number; provider: ArchiveProvider }>(
  items: T[]
): Array<{ kind: 'era'; provider: ArchiveProvider } | { kind: 'item'; item: T }> {
  const providers = new Set(items.map((item) => item.provider));
  const switched = providers.size > 1;
  const out: Array<{ kind: 'era'; provider: ArchiveProvider } | { kind: 'item'; item: T }> = [];

  let lastProvider: ArchiveProvider | null = null;
  for (const item of items) {
    if (switched && item.provider !== lastProvider) {
      out.push({ kind: 'era', provider: item.provider });
      lastProvider = item.provider;
    }
    out.push({ kind: 'item', item });
  }
  return out;
}
