import { T, t } from 'gt-react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';

type PlacementPoint = {
  year: number;
  finalRank: number | null;
  teamCount: number;
  played: boolean;
};

export function OwnerPlacementChart({ timeline }: { timeline: PlacementPoint[] }) {
  const chartConfig = {
    place: {
      label: t('Place'),
      color: 'hsl(var(--chart-1))',
    },
    teamCount: {
      label: t('League size'),
      color: 'hsl(var(--muted-foreground))',
    },
  } satisfies ChartConfig;

  const chartData = [...timeline]
    .toSorted((a, b) => a.year - b.year)
    .map((point) => ({
      year: String(point.year),
      place: point.played ? point.finalRank : null,
      teamCount: point.teamCount > 0 ? point.teamCount : null,
      played: point.played,
    }));

  const ranks = chartData
    .map((point) => point.place)
    .filter((place): place is number => place !== null && place >= 1);

  if (ranks.length === 0) {
    return null;
  }

  const sizes = chartData
    .map((point) => point.teamCount)
    .filter((count): count is number => count !== null && count >= 1);
  const maxY = Math.max(...ranks, ...sizes, 2);

  return (
    <section className="mt-12 border-t border-league-border pt-8">
      <h2 className="mb-2 font-display text-2xl tracking-wide uppercase">
        <T>Placement</T>
      </h2>
      <p className="mb-6 font-serif text-lg italic text-league-muted">
        <T>Final place by Season against league size — 1st at the top.</T>
      </p>
      <ChartContainer config={chartConfig} className="aspect-[2/1] w-full min-h-[220px]">
        <LineChart
          accessibilityLayer
          data={chartData}
          margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="year"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            interval="preserveStartEnd"
          />
          <YAxis
            reversed
            domain={[1, maxY]}
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            width={28}
            ticks={yTicks(maxY)}
          />
          <ChartTooltip
            cursor={{ stroke: 'hsl(var(--league-border))' }}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(_, payload) => {
                  const point = payload?.[0]?.payload as
                    | { year?: string; played?: boolean }
                    | undefined;
                  if (!point?.year) {
                    return '';
                  }
                  if (point.played === false) {
                    return `${point.year} · ${t('Did not play')}`;
                  }
                  return String(point.year);
                }}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          <Line
            type="monotone"
            dataKey="teamCount"
            stroke="var(--color-teamCount)"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
            activeDot={{
              r: 4,
              fill: 'var(--color-teamCount)',
              strokeWidth: 0,
            }}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="place"
            stroke="var(--color-place)"
            strokeWidth={2.5}
            dot={{
              r: 4,
              fill: 'var(--color-place)',
              strokeWidth: 0,
            }}
            activeDot={{
              r: 6,
              fill: 'var(--color-place)',
              strokeWidth: 0,
            }}
            connectNulls={false}
          />
        </LineChart>
      </ChartContainer>
    </section>
  );
}

function yTicks(maxY: number): number[] {
  if (maxY <= 6) {
    return Array.from({ length: maxY }, (_, index) => index + 1);
  }
  const step = maxY <= 12 ? 2 : 3;
  const ticks = [1];
  for (let value = step; value < maxY; value += step) {
    ticks.push(value);
  }
  if (ticks[ticks.length - 1] !== maxY) {
    ticks.push(maxY);
  }
  return ticks;
}
