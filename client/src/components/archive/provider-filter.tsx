import { Link } from '@tanstack/react-router';
import {
  providerFilterLabel,
  providerFilterOptions,
  type AnalyticsProvider,
  type AnalyticsProviderFilter,
} from '@/lib/analytics-search';
import { cn } from '@/lib/utils';

export function ProviderFilter({
  current,
  switchedLeague,
  providers,
}: {
  current: AnalyticsProviderFilter;
  switchedLeague: boolean;
  /** Providers present on this League’s Seasons. */
  providers: AnalyticsProvider[];
}) {
  if (!switchedLeague) {
    return null;
  }

  const options = providerFilterOptions(providers);

  return (
    <div className="mt-6 flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = option === current;
        return (
          <Link
            key={option}
            to="."
            search={(prev) => ({ ...prev, provider: option })}
            className={cn(
              'inline-flex items-center border px-3 py-1.5 font-display text-xs tracking-[0.15em] uppercase transition-colors',
              selected
                ? 'border-league-accent bg-league-accent text-league-accent-foreground'
                : 'border-league-border text-league-muted hover:border-league-accent/50 hover:text-league-fg'
            )}
          >
            {providerFilterLabel(option)}
          </Link>
        );
      })}
    </div>
  );
}
