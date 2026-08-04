import { useEffect, useState } from 'react';
import { T } from 'gt-react';
import { Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useReducedMotion } from '@/lib/use-in-view';

type MockProps = {
  /** When false, render the final state with no keyframe animation. */
  animated?: boolean;
};

const STAGGER_MS = 110;

const STANDINGS_ROWS = [
  { rank: 1, team: 'Gridiron Saints', record: '11–3', points: '1,482', champion: true },
  { rank: 2, team: 'Blitz Brigade', record: '10–4', points: '1,401', champion: false },
  { rank: 3, team: 'End Zone Prophets', record: '9–5', points: '1,355', champion: false },
  { rank: 4, team: 'Fourth & Long', record: '7–7', points: '1,210', champion: false },
  { rank: 5, team: 'Sack Lunch', record: '5–9', points: '1,089', champion: false },
];

export function StandingsMock({ animated = true }: MockProps) {
  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-baseline justify-between">
        <p className="font-display text-[10px] tracking-[0.25em] text-muted-foreground uppercase">
          <T>2024 Season</T>
        </p>
        <p className="font-display text-[10px] tracking-[0.25em] text-brand uppercase">
          <T>Standings</T>
        </p>
      </div>
      <div className="mt-3 flex-1 space-y-1.5">
        {STANDINGS_ROWS.map((row, index) => (
          <div
            key={row.team}
            className={cn(
              'flex items-center gap-3 border border-foreground/10 bg-background px-3 py-2',
              row.champion && 'border-l-2 border-l-brand',
              animated && 'landing-anim-rise'
            )}
            style={animated ? { animationDelay: `${index * STAGGER_MS}ms` } : undefined}
          >
            <span className="w-4 font-display text-xs text-muted-foreground">{row.rank}</span>
            <span className="flex-1 truncate text-sm font-medium">{row.team}</span>
            <span className="font-mono text-xs tabular-nums text-foreground/80">{row.record}</span>
            <span className="hidden w-12 text-right font-mono text-xs tabular-nums text-muted-foreground sm:inline">
              {row.points}
            </span>
            {row.champion ? (
              <Trophy className="size-3.5 text-brand" strokeWidth={2} aria-hidden />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

const CAREER_CHIPS = [
  { label: "1st '23", trophy: true },
  { label: "1st '21", trophy: true },
  { label: "2nd '19", trophy: false },
];

export function OwnerCareerMock({ animated = true }: MockProps) {
  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-baseline justify-between">
        <p className="font-display text-[10px] tracking-[0.25em] text-muted-foreground uppercase">
          <T>Owner career</T>
        </p>
        <p className="font-display text-[10px] tracking-[0.25em] text-brand uppercase">
          <T>2015–2024</T>
        </p>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full border border-brand/40 bg-brand/10 font-display text-sm text-brand">
          DR
        </span>
        <div>
          <p className="font-display text-lg leading-tight uppercase">D. Rocha</p>
          <p className="font-serif text-sm italic text-muted-foreground">
            <T>10 seasons</T>
          </p>
        </div>
        <div className="ml-auto text-right">
          <p className="font-display-heavy text-3xl leading-none tabular-nums">78–42</p>
          <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">.650</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {CAREER_CHIPS.map((chip, index) => (
          <span
            key={chip.label}
            className={cn(
              'inline-flex items-center gap-1.5 border px-2.5 py-1 font-display text-[11px] tracking-wider uppercase',
              chip.trophy
                ? 'border-brand/50 bg-brand/10 text-brand'
                : 'border-foreground/15 text-muted-foreground',
              animated && 'landing-anim-pop'
            )}
            style={animated ? { animationDelay: `${350 + index * STAGGER_MS}ms` } : undefined}
          >
            {chip.trophy ? <Trophy className="size-3" strokeWidth={2} aria-hidden /> : null}
            {chip.label}
          </span>
        ))}
      </div>
      <div className="mt-auto pt-4">
        <div className="flex items-baseline justify-between">
          <p className="font-display text-[10px] tracking-[0.25em] text-muted-foreground uppercase">
            <T>Win rate</T>
          </p>
          <p className="font-mono text-xs tabular-nums text-foreground/80">65%</p>
        </div>
        <div className="mt-1.5 h-1.5 w-full bg-foreground/10">
          <div
            className={cn('h-full w-[65%] bg-brand', animated && 'landing-anim-fill')}
            style={animated ? { animationDelay: '500ms' } : undefined}
          />
        </div>
      </div>
    </div>
  );
}

const RIVALRY_OWNERS = ['DR', 'MB', 'TL', 'JC'];
const RIVALRY_CELLS: Array<Array<{ score: string; winning: boolean } | null>> = [
  [
    null,
    { score: '8–2', winning: true },
    { score: '5–5', winning: false },
    { score: '6–4', winning: true },
  ],
  [
    { score: '2–8', winning: false },
    null,
    { score: '4–6', winning: false },
    { score: '7–3', winning: true },
  ],
  [
    { score: '5–5', winning: false },
    { score: '6–4', winning: true },
    null,
    { score: '3–7', winning: false },
  ],
  [
    { score: '4–6', winning: false },
    { score: '3–7', winning: false },
    { score: '7–3', winning: true },
    null,
  ],
];

export function RivalryMock({ animated = true }: MockProps) {
  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-baseline justify-between">
        <p className="font-display text-[10px] tracking-[0.25em] text-muted-foreground uppercase">
          <T>All-time</T>
        </p>
        <p className="font-display text-[10px] tracking-[0.25em] text-brand uppercase">
          <T>Rivalry matrix</T>
        </p>
      </div>
      <div className="mt-3 grid flex-1 grid-cols-[auto_repeat(4,1fr)] content-start gap-1">
        <span />
        {RIVALRY_OWNERS.map((owner) => (
          <span
            key={`head-${owner}`}
            className="pb-1 text-center font-display text-[10px] tracking-widest text-muted-foreground"
          >
            {owner}
          </span>
        ))}
        {RIVALRY_CELLS.map((row, rowIndex) => (
          <RivalryRow
            key={RIVALRY_OWNERS[rowIndex]}
            row={row}
            rowIndex={rowIndex}
            animated={animated}
          />
        ))}
      </div>
    </div>
  );
}

function RivalryRow({
  row,
  rowIndex,
  animated,
}: {
  row: Array<{ score: string; winning: boolean } | null>;
  rowIndex: number;
  animated: boolean;
}) {
  return (
    <>
      <span className="pr-1 text-right font-display text-[10px] leading-7 tracking-widest text-muted-foreground">
        {RIVALRY_OWNERS[rowIndex]}
      </span>
      {row.map((cell, colIndex) => {
        const order = rowIndex * row.length + colIndex;
        return (
          <span
            key={`${rowIndex}-${colIndex}`}
            className={cn(
              'flex h-7 items-center justify-center border font-mono text-[11px] tabular-nums',
              cell === null && 'border-transparent text-muted-foreground/50',
              cell?.winning && 'border-brand/40 bg-brand/15 text-brand',
              cell && !cell.winning && 'border-foreground/10 text-muted-foreground',
              animated && cell && 'landing-anim-pop'
            )}
            style={animated && cell ? { animationDelay: `${order * 60}ms` } : undefined}
          >
            {cell ? cell.score : '—'}
          </span>
        );
      })}
    </>
  );
}

const SCREENS = [
  { id: 'standings', Component: StandingsMock },
  { id: 'careers', Component: OwnerCareerMock },
  { id: 'rivalries', Component: RivalryMock },
] as const;

const CYCLE_MS = 4800;

/**
 * Browser-chrome frame that auto-cycles the mock screens with an interruptible
 * crossfade. The active screen remounts on each visit so its keyframes replay;
 * inactive screens render their final state so the exit fade stays smooth.
 */
export function MockFrame() {
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    const interval = setInterval(() => {
      setActive((current) => (current + 1) % SCREENS.length);
    }, CYCLE_MS);
    return () => clearInterval(interval);
  }, [reducedMotion]);

  return (
    <figure aria-hidden="true" className="w-full select-none">
      <div
        className="w-full border border-foreground/15 bg-card"
        style={{ boxShadow: '0 24px 60px -24px hsl(var(--foreground) / 0.35)' }}
      >
        <div className="flex items-center gap-2 border-b border-foreground/10 px-3 py-2">
          <span className="size-2 shrink-0 rounded-full bg-foreground/20" />
          <span className="size-2 shrink-0 rounded-full bg-foreground/20" />
          <span className="size-2 shrink-0 rounded-full bg-brand/60" />
          <span className="ml-2 min-w-0 flex-1 truncate border border-foreground/10 bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
            fantasy.danirolopes.com.br/league/your-league
          </span>
        </div>
        <div className="relative h-72 w-full overflow-hidden sm:h-80">
          {SCREENS.map(({ id, Component }, index) => (
            <div
              key={id}
              className={cn(
                'landing-screen absolute inset-0',
                index === active
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none translate-y-2 opacity-0'
              )}
            >
              <Component
                key={index === active ? 'active' : 'idle'}
                animated={index === active && !reducedMotion}
              />
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 flex items-center justify-center gap-4">
        {SCREENS.map((screen, index) => (
          <span
            key={screen.id}
            className={cn(
              'flex items-center gap-1.5 font-display text-[10px] tracking-[0.2em] uppercase transition-colors duration-300',
              index === active ? 'text-brand' : 'text-muted-foreground/60'
            )}
          >
            <span
              className={cn(
                'size-1 rounded-full transition-colors duration-300',
                index === active ? 'bg-brand' : 'bg-muted-foreground/40'
              )}
            />
            {screen.id === 'standings' ? (
              <T>Standings</T>
            ) : screen.id === 'careers' ? (
              <T>Careers</T>
            ) : (
              <T>Rivalries</T>
            )}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
