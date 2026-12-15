import { T, t } from 'gt-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useInView, useReducedMotion } from '@/lib/use-in-view';
import { cn } from '@/lib/utils';

export type RankRaceSnapshot = {
  year: number;
  championOwnerId: string | null;
  rows: Array<{
    ownerId: string;
    rank: number;
    wins: number;
    losses: number;
    ties: number;
  }>;
};

type RaceOwner = { ownerId: string; displayName: string };

/** Distinct hues that read on the dark League surface; assigned by final all-time rank. */
const OWNER_COLORS = [
  '#ffb400',
  '#4d9fff',
  '#ff5a5f',
  '#00c2a8',
  '#b37cff',
  '#7ddc4f',
  '#ff7ac6',
  '#3fd0ff',
  '#ff8c42',
  '#f2e863',
  '#d9a46c',
  '#9aa5ff',
  '#6ef0c8',
  '#ff9e9e',
];

const TOP_N = 10;
const HOLD_MS = 900;
const MOVE_MS = 1300;
const SPEEDS = [0.5, 1, 2] as const;

const FG = 'hsl(var(--league-fg))';
const MUTED = 'hsl(var(--league-muted))';
const BORDER = 'hsl(var(--league-border))';
const ACCENT = 'hsl(var(--league-accent))';
const SURFACE = 'hsl(var(--league-surface))';
const BG = 'hsl(var(--league-bg))';

type Point = [number, number];
type Bezier = [Point, Point, Point, Point];

const lerp = (a: number, b: number, amount: number) => a + (b - a) * amount;
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const fmt = (n: number) => n.toFixed(1);

/** Bump-chart segment: horizontal tangents at both ends. */
function bumpSegment(p0: Point, p3: Point): Bezier {
  const dx = (p3[0] - p0[0]) / 2;
  return [p0, [p0[0] + dx, p0[1]], [p3[0] - dx, p3[1]], p3];
}

/** First part of a cubic Bézier, cut at `cut` (de Casteljau). */
function splitBezier(bezier: Bezier, cut: number): Bezier {
  const mix = (a: Point, b: Point): Point => [lerp(a[0], b[0], cut), lerp(a[1], b[1], cut)];
  const [p0, p1, p2, p3] = bezier;
  const a = mix(p0, p1);
  const b = mix(p1, p2);
  const c = mix(p2, p3);
  const d = mix(a, b);
  const e = mix(b, c);
  return [p0, a, d, mix(d, e)];
}

const curveTo = (bezier: Bezier) =>
  `C${fmt(bezier[1][0])},${fmt(bezier[1][1])} ${fmt(bezier[2][0])},${fmt(bezier[2][1])} ${fmt(bezier[3][0])},${fmt(bezier[3][1])}`;

function formatRecord(wins: number, losses: number, ties: number): string {
  return ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;
}

/**
 * Animated bump chart: season by season, the all-time rank of every Owner,
 * highlighting each year's top 10.
 */
export function AllTimeRankRace({
  history,
  owners,
}: {
  history: RankRaceSnapshot[];
  owners: RaceOwner[];
}) {
  const reducedMotion = useReducedMotion();
  const { ref: inViewRef, inView } = useInView<HTMLDivElement>(0.35);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(900);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next) {
        setWidth(Math.round(next));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const model = useMemo(() => {
    const years = history.map((snapshot) => snapshot.year);
    const names = new Map(owners.map((owner) => [owner.ownerId, owner.displayName]));
    const last = history.at(-1);
    const orderedIds = [
      ...(last?.rows.map((row) => row.ownerId) ?? []),
      ...new Set(history.flatMap((snapshot) => snapshot.rows.map((row) => row.ownerId))),
    ].filter((id, index, all) => all.indexOf(id) === index);
    const lines = orderedIds.map((ownerId, index) => {
      const byYear = history.map(
        (snapshot) => snapshot.rows.find((row) => row.ownerId === ownerId) ?? null
      );
      return {
        ownerId,
        name: names.get(ownerId) ?? '—',
        color: OWNER_COLORS[index % OWNER_COLORS.length] ?? '#ffb400',
        byYear,
      };
    });
    const maxRank = Math.max(0, ...history.map((snapshot) => snapshot.rows.length));
    const champions = history.map((snapshot) =>
      snapshot.championOwnerId ? (names.get(snapshot.championOwnerId) ?? null) : null
    );
    return { years, lines, maxRank, champions };
  }, [history, owners]);

  const maxT = Math.max(0, model.years.length - 1);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const started = useRef(false);
  const timeRef = useRef(0);
  const stepElapsed = useRef(0);

  const setT = useCallback((next: number) => {
    timeRef.current = next;
    stepElapsed.current = 0;
    setTime(next);
  }, []);

  // Autoplay once when scrolled into view; reduced motion jumps to the final standings.
  useEffect(() => {
    if (started.current || !inView || maxT === 0) {
      if (maxT === 0) {
        setT(0);
      }
      return;
    }
    started.current = true;
    if (reducedMotion) {
      setT(maxT);
    } else {
      setT(0);
      setPlaying(true);
    }
  }, [inView, maxT, reducedMotion, setT]);

  useEffect(() => {
    if (!playing) {
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) * speed;
      last = now;
      const base = Math.floor(timeRef.current + 1e-9);
      if (base >= maxT) {
        timeRef.current = maxT;
        setTime(maxT);
        setPlaying(false);
        return;
      }
      stepElapsed.current += dt;
      let next = base;
      if (stepElapsed.current >= HOLD_MS) {
        const progress = Math.min(1, (stepElapsed.current - HOLD_MS) / MOVE_MS);
        next = base + progress;
        if (progress >= 1) {
          next = base + 1;
          stepElapsed.current = 0;
        }
      }
      timeRef.current = next;
      setTime(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, maxT]);

  if (model.years.length === 0 || model.maxRank === 0) {
    return null;
  }

  // ---------- layout ----------
  const compact = width < 640;
  const labelW = compact ? 118 : 196;
  const padL = compact ? 26 : 40;
  const x0 = padL;
  const x1 = Math.max(x0 + 40, width - labelW - (compact ? 18 : 28));
  const top = 22;
  const row = compact ? 30 : 42;
  const topRows = Math.min(TOP_N, model.maxRank);
  const overflowRows = Math.min(8, Math.max(0, model.maxRank - TOP_N));
  const overflowStep = compact ? 7 : 10;
  const yOf = (rank: number) =>
    rank <= TOP_N
      ? top + (rank - 1) * row
      : top + (TOP_N - 1) * row + row * 0.75 + Math.min(rank - TOP_N - 1, 7) * overflowStep;
  const plotBottom = overflowRows > 0 ? yOf(TOP_N + overflowRows) + 12 : yOf(topRows) + 16;
  const height = plotBottom + 34;
  const xOf = (index: number) => (maxT === 0 ? x0 : x0 + ((x1 - x0) * index) / maxT);

  // ---------- frame ----------
  const i = Math.floor(time + 1e-9);
  const j = Math.min(i + 1, maxT);
  const u = easeInOut(Math.min(1, Math.max(0, time - i)));
  const current = Math.round(time);
  const headX = lerp(xOf(i), xOf(j), u);

  const heads = model.lines.flatMap((line) => {
    const now = line.byYear[i];
    const next = line.byYear[j];
    if (!now && !(next && u > 0)) {
      return [];
    }
    let d = '';
    const dots: Point[] = [];
    let prev: Point | null = null;
    for (let k = 0; k <= i; k += 1) {
      const entry = line.byYear[k];
      if (!entry) {
        continue;
      }
      const point: Point = [xOf(k), yOf(entry.rank)];
      d += prev ? curveTo(bumpSegment(prev, point)) : `M${fmt(point[0])},${fmt(point[1])}`;
      dots.push(point);
      prev = point;
    }
    let head: Point;
    let rank: number;
    let appear = 1;
    if (now && next && j > i && u > 0) {
      const partial = splitBezier(
        bumpSegment([xOf(i), yOf(now.rank)], [xOf(j), yOf(next.rank)]),
        u
      );
      d += curveTo(partial);
      head = partial[3];
      rank = lerp(now.rank, next.rank, u);
    } else if (!now && next) {
      head = [xOf(j), yOf(next.rank)];
      rank = next.rank;
      appear = u;
      d = `M${fmt(head[0])},${fmt(head[1])}`;
    } else if (now) {
      head = [xOf(i), yOf(now.rank)];
      rank = now.rank;
    } else {
      return [];
    }
    const inTop = Math.max(0, Math.min(1, TOP_N + 1 - rank));
    const from = now ?? { wins: 0, losses: 0, ties: 0 };
    const to = next ?? from;
    const settled = line.byYear[current];
    const before = current > 0 ? line.byYear[current - 1] : null;
    return [
      {
        ...line,
        d,
        dots,
        head,
        rank,
        inTop,
        opacity: (0.14 + 0.86 * inTop) * appear,
        wins: Math.round(lerp(from.wins, to.wins, u)),
        losses: Math.round(lerp(from.losses, to.losses, u)),
        ties: Math.round(lerp(from.ties, to.ties, u)),
        delta: settled && before ? before.rank - settled.rank : 0,
        isNew: current > 0 && Boolean(settled) && !before,
      },
    ];
  });
  // Paint #1 last so it sits on top.
  heads.sort((a, b) => b.rank - a.rank);

  const watermark = compact ? 64 : 132;
  const champion = model.champions[current];
  const atEnd = time >= maxT;

  return (
    <section className="mb-12" ref={inViewRef}>
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden border border-league-border bg-league-surface/30"
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={t('All-time rank by season, top 10 highlighted')}
          className="block font-display"
        >
          <text
            x={x1 - 6}
            y={plotBottom - (compact ? 18 : 30)}
            textAnchor="end"
            fontFamily="var(--font-display-heavy)"
            fontSize={watermark}
            fill={FG}
            opacity={0.06}
          >
            {model.years[current]}
          </text>
          {champion ? (
            <text
              x={x1 - 8}
              y={plotBottom - (compact ? 6 : 12)}
              textAnchor="end"
              fontSize={compact ? 11 : 14}
              letterSpacing="0.15em"
              fill={ACCENT}
              opacity={0.85}
            >
              {`${model.years[current]} · ${t('Champion')} · ${champion}`.toUpperCase()}
            </text>
          ) : null}

          {Array.from({ length: topRows }, (_, index) => {
            const rank = index + 1;
            const y = yOf(rank);
            return (
              <g key={rank}>
                <line
                  x1={x0 - 6}
                  x2={x1}
                  y1={y}
                  y2={y}
                  stroke={BORDER}
                  strokeOpacity={0.6}
                  strokeDasharray={rank === 1 ? undefined : '2 6'}
                />
                <text
                  x={x0 - 14}
                  y={y + 5}
                  textAnchor="end"
                  fontSize={compact ? 12 : 15}
                  fill={rank === 1 ? ACCENT : MUTED}
                >
                  {rank}
                </text>
              </g>
            );
          })}
          {overflowRows > 0 ? (
            <g>
              <rect
                x={x0 - 6}
                y={yOf(TOP_N + 1) - 8}
                width={x1 - x0 + 6}
                height={yOf(TOP_N + overflowRows) - yOf(TOP_N + 1) + 16}
                fill={FG}
                opacity={0.03}
              />
              <text
                x={x0 - 14}
                y={yOf(TOP_N + 1) + 6}
                textAnchor="end"
                fontSize={compact ? 9 : 11}
                fill={MUTED}
              >
                {`${TOP_N + 1}+`}
              </text>
            </g>
          ) : null}

          {model.years.map((year, index) => {
            const on = index === current;
            const show = on || !compact || index === 0 || index === maxT || index % 2 === 0;
            if (!show) {
              return null;
            }
            return (
              <text
                key={year}
                x={xOf(index)}
                y={height - 12}
                textAnchor="middle"
                fontSize={on ? (compact ? 14 : 17) : compact ? 10 : 13}
                fill={on ? ACCENT : index <= time ? MUTED : BORDER}
              >
                {on ? year : `'${String(year).slice(2)}`}
              </text>
            );
          })}
          <line
            x1={headX}
            x2={headX}
            y1={top - 14}
            y2={plotBottom}
            stroke={ACCENT}
            strokeOpacity={0.2}
          />

          {heads.map((head) => {
            const color = head.inTop > 0.01 ? head.color : MUTED;
            return (
              <g key={head.ownerId} opacity={head.opacity}>
                {head.inTop > 0.3 ? (
                  <path
                    d={head.d}
                    fill="none"
                    stroke={color}
                    strokeWidth={compact ? 6 : 9}
                    strokeOpacity={0.12}
                    strokeLinecap="round"
                  />
                ) : null}
                <path
                  d={head.d}
                  fill="none"
                  stroke={color}
                  strokeWidth={lerp(1.25, compact ? 2.5 : 3.25, head.inTop)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {head.dots.map(([cx, cy]) => (
                  <circle key={`${cx}`} cx={cx} cy={cy} r={compact ? 1.8 : 2.4} fill={color} />
                ))}
                <circle
                  cx={head.head[0]}
                  cy={head.head[1]}
                  r={lerp(2.5, compact ? 5 : 6.5, head.inTop)}
                  fill={color}
                  stroke={BG}
                  strokeWidth={2}
                />
              </g>
            );
          })}

          {heads
            .filter((head) => head.inTop > 0.01)
            .map((head) => {
              const [x, y] = head.head;
              const pillW = labelW - (compact ? 6 : 26);
              const boxH = compact ? 22 : 28;
              const badgeX = pillW + 5;
              return (
                <g
                  key={`label-${head.ownerId}`}
                  transform={`translate(${fmt(x + (compact ? 9 : 13))},${fmt(y)})`}
                  opacity={head.inTop * head.opacity}
                >
                  <rect
                    x={0}
                    y={-boxH / 2}
                    width={pillW}
                    height={boxH}
                    rx={4}
                    fill={SURFACE}
                    stroke={head.color}
                    strokeOpacity={0.55}
                  />
                  <rect x={0} y={-boxH / 2} width={boxH} height={boxH} rx={4} fill={head.color} />
                  <text
                    x={boxH / 2}
                    y={compact ? 4.5 : 5.5}
                    textAnchor="middle"
                    fontSize={compact ? 13 : 16}
                    fontWeight={700}
                    fill="#0b0b0b"
                  >
                    {Math.round(head.rank)}
                  </text>
                  <text
                    x={boxH + 7}
                    y={compact ? 4.5 : 5.5}
                    fontSize={compact ? 12 : 15}
                    letterSpacing="0.04em"
                    fill={FG}
                  >
                    {truncate(head.name.toUpperCase(), compact ? 9 : 13)}
                  </text>
                  {compact ? null : (
                    <text
                      x={pillW - 8}
                      y={5}
                      textAnchor="end"
                      fontSize={13}
                      fill={MUTED}
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {formatRecord(head.wins, head.losses, head.ties)}
                    </text>
                  )}
                  {compact ? null : head.isNew ? (
                    <text x={badgeX} y={4} fontSize={11} fill={ACCENT}>
                      {t('NEW')}
                    </text>
                  ) : head.delta !== 0 ? (
                    <text
                      x={badgeX}
                      y={4}
                      fontSize={12}
                      fill={head.delta > 0 ? '#3ee07f' : '#ff5d6c'}
                    >
                      {`${head.delta > 0 ? '▲' : '▼'}${Math.abs(head.delta)}`}
                    </text>
                  ) : null}
                </g>
              );
            })}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ControlButton
          selected={playing}
          onClick={() => {
            if (atEnd) {
              setT(0);
              setPlaying(true);
              return;
            }
            setPlaying((value) => !value);
          }}
        >
          {playing ? <T>Pause</T> : atEnd ? <T>Replay</T> : <T>Play</T>}
        </ControlButton>
        <input
          type="range"
          min={0}
          max={maxT * 100}
          value={Math.round(time * 100)}
          onChange={(event) => {
            setPlaying(false);
            setT(Number(event.target.value) / 100);
          }}
          aria-label={t('Season')}
          aria-valuetext={String(model.years[current])}
          className="h-1 min-w-32 flex-1 accent-[hsl(var(--league-accent))]"
        />
        {SPEEDS.map((option) => (
          <ControlButton key={option} selected={speed === option} onClick={() => setSpeed(option)}>
            {`${option}×`}
          </ControlButton>
        ))}
      </div>
      <p className="mt-3 font-serif text-sm italic text-league-muted">
        <T>Rank after each Season. Ranked by weighted win%: every year back counts 5% less.</T>
      </p>
    </section>
  );
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function ControlButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'inline-flex items-center border px-3 py-1.5 font-display text-xs tracking-[0.15em] uppercase transition-colors',
        selected
          ? 'border-league-accent bg-league-accent text-league-accent-foreground'
          : 'border-league-border text-league-muted hover:border-league-accent/50 hover:text-league-fg'
      )}
    >
      {children}
    </button>
  );
}
