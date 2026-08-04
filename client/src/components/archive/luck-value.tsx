import { T } from 'gt-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatExpectedWins, formatLuck, luckTone } from '@/lib/analytics-search';
import { cn } from '@/lib/utils';

const luckToneClass = {
  lucky: 'text-emerald-400',
  unlucky: 'text-rose-400',
  neutral: 'text-league-muted',
} as const;

export function LuckValue({
  luck,
  expectedWins,
  className,
  stacked = false,
}: {
  luck: number;
  expectedWins: number;
  className?: string;
  /** Put EW on its own line under the luck delta (e.g. tight stat grids). */
  stacked?: boolean;
}) {
  const tone = luckTone(luck);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex cursor-help font-mono tabular-nums underline decoration-dotted decoration-league-muted/70 underline-offset-4',
            stacked ? 'flex-col items-start gap-0.5' : 'items-baseline gap-1.5',
            className
          )}
        >
          <span className={luckToneClass[tone]}>{formatLuck(luck)}</span>
          <span className="text-league-muted">
            <T>EW</T> {formatExpectedWins(expectedWins)}
          </span>
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs space-y-1.5 font-sans normal-case">
        <p className="font-display text-xs tracking-[0.15em] text-muted-foreground uppercase">
          <T>Luck</T>
        </p>
        <p>
          <T>
            Actual wins minus expected wins for this Season. Positive means more wins than weekly
            scoring deserved; negative means fewer.
          </T>
        </p>
        <p className="text-muted-foreground">
          <T>
            Expected wins (EW) sum each week’s share of Teams outscored — so the total matches this
            Season’s length.
          </T>
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
