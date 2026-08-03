import { Link } from '@tanstack/react-router';
import { T } from 'gt-react';
import { providerFilterLabel, type AnalyticsProviderFilter } from '@/lib/analytics-search';

const OPTIONS: AnalyticsProviderFilter[] = ['all', 'nfl_fantasy', 'sleeper'];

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
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <span className="font-display text-xs tracking-[0.2em] text-league-muted uppercase">
        <T>Provider</T>
      </span>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((option) => (
          <Link
            key={option}
            to="."
            search={{ provider: option }}
            className={
              option === current
                ? 'font-display text-xs tracking-[0.15em] text-league-accent uppercase'
                : 'font-display text-xs tracking-[0.15em] text-league-muted uppercase hover:text-league-fg'
            }
          >
            {providerFilterLabel(option)}
          </Link>
        ))}
      </div>
    </div>
  );
}
