"use client";

import type { CSSProperties } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TooltipCard } from "@/components/ui/tooltip-card";
import { formatDay, formatNumber, formatTaka, formatTakaExact, formatWeekday, plural } from "@/lib/format";
import type { DayPoint } from "@/lib/metrics";
import { axisBounds, spreadLabels, type WeekRow } from "@/lib/overview";
import { weekdayOf } from "@/lib/time";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const TOP = 8;
const PLOT = 112;
const AXIS = 24;
const LABEL_GAP = 16;

/** Both axis ends are round numbers, so "৳80k" reads better than "৳80.0k". */
const axisTaka = (value: number) => formatTaka(value).replace(".0k", "k");
const weekday = (row: WeekRow) => formatWeekday(weekdayOf(row.current.day));
const currentRevenue = (row: WeekRow) => row.current.revenue;
const previousRevenue = (row: WeekRow) => row.previous.revenue;

/** Two weeks laid over each other, Sunday to Saturday. The line names sit at the right end, so no key is needed. */
export function WeekLines({ rows }: { rows: WeekRow[] }) {
  const animate = !useReducedMotion();
  const [low, high] = axisBounds(rows.flatMap((row) => [row.current.revenue, row.previous.revenue]));
  const yOf = (revenue: number) => TOP + ((high - revenue) / (high - low || 1)) * PLOT;
  const last = rows[rows.length - 1];
  const [thisY, lastY] = spreadLabels(yOf(last.current.revenue), yOf(last.previous.revenue), LABEL_GAP);
  const line = { type: "linear", isAnimationActive: animate, animationDuration: 250, className: "draw" } as const;

  return (
    <div className="relative mt-auto pt-2 text-xs" style={{ "--delay": "800ms" } as CSSProperties}>
      <ResponsiveContainer width="100%" height={TOP + PLOT + AXIS}>
        <LineChart data={rows} margin={{ top: TOP, right: 72, bottom: 0, left: 0 }}
          aria-label="Revenue each day, this week and last week. Use the arrow keys to read each day.">
          <XAxis dataKey={weekday} height={AXIS} interval={0} tickLine={false} tickMargin={4}
            axisLine={false} tick={{ className: "fill-muted" }} />
          <YAxis domain={[low, high]} ticks={[low, high]} width={48} tickLine={false} axisLine={false}
            tickFormatter={axisTaka} tick={{ className: "fill-muted" }} />
          <Tooltip isAnimationActive={false} position={{ y: -96 }} allowEscapeViewBox={{ y: true }} cursor={{ className: "stroke-line" }}
            content={({ active, payload }) => active && payload?.length ? <WeekTooltip row={payload[0].payload} /> : null} />
          <Line {...line} dataKey={previousRevenue} stroke="var(--color-muted)" strokeWidth={1.5} strokeDasharray="4 4"
            dot={false} activeDot={{ r: 3, className: "fill-muted" }} />
          <Line {...line} dataKey={currentRevenue} stroke="var(--color-ink)" strokeWidth={2.5}
            dot={false} activeDot={{ r: 4, className: "fill-ink" }} />
        </LineChart>
      </ResponsiveContainer>
      {/* pt-2 is 8px, and half a line of text is another 8, so the offsets cancel out. */}
      <span className="absolute right-0 w-16 font-semibold" style={{ top: thisY }}>This week</span>
      <span className="absolute right-0 w-16 text-muted" style={{ top: lastY }}>Last week</span>
    </div>
  );
}

function WeekTooltip({ row }: { row: WeekRow }) {
  return (
    <TooltipCard value={formatTakaExact(row.current.revenue)}>
      <DayLine point={row.current} />
      <strong className="mt-2 block font-semibold">{formatTakaExact(row.previous.revenue)}</strong>
      <DayLine point={row.previous} />
    </TooltipCard>
  );
}

const DayLine = ({ point }: { point: DayPoint }) => (
  <span className="block">
    {formatDay(point.day)}, {plural(point.sessions, "session")}, {formatNumber(point.kwh)} kWh
  </span>
);
