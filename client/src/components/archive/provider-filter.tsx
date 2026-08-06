import { Link } from '@tanstack/react-router';
import { providerFilterLabel, type AnalyticsProviderFilter } from '@/lib/analytics-search';
import { cn } from '@/lib/utils';

const OPTIONS: AnalyticsProviderFilter[] = ['all', 'nfl_fantasy', 'sleeper', 'espn'];

export function ProviderFilter({
  current,
  switchedLeague,
}: {
  current: AnalyticsProviderFilter;
  switchedLeague: boolean;
}) {
  if (!switchedLeague) {
    return null;
  }

  return (
    <div className="mt-6 flex flex-wrap gap-2">
      {OPTIONS.map((option) => {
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
