import type { SVGProps } from 'react';
import { cn } from '@/lib/utils';

type IconProps = SVGProps<SVGSVGElement> & {
  className?: string;
};

/** Crown — Season champion. */
export function ChampionIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn('size-12', className)}
      {...props}
    >
      <path d="M3.5 16.5 5 8l4.5 3.5L12 5l2.5 6.5L19 8l1.5 8.5H3.5Z" />
      <path d="M4 19.5h16" />
    </svg>
  );
}

/** Medal — Season runner-up. */
export function RunnerUpIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn('size-12', className)}
      {...props}
    >
      <path d="M8.5 1.5 10.25 8.5h3.5L15.5 1.5" />
      <circle cx="12" cy="15" r="6.5" />
      <text
        x="12"
        y="18"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        2
      </text>
    </svg>
  );
}

/** Toilet — Season last place (lanterna). */
export function LastPlaceIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn('size-14', className)}
      {...props}
    >
      {/* Tank */}
      <rect x="4" y="3.5" width="7" height="12.5" rx="1.5" />
      {/* Flush lever */}
      <path d="M11 6.75h2.5" />
      {/* Seat */}
      <path d="M11 16h16" />
      {/* Bowl */}
      <path d="M27 16c0 5.2-3.6 8.75-8 8.75S11 21.2 11 16" />
      {/* Water */}
      <path d="M15 19.75h8" />
      {/* Pedestal */}
      <path d="M17 24.75v2.25h4v-2.25" />
      {/* Base */}
      <path d="M14.75 29h8.5" />
    </svg>
  );
}
