"use client";

import { useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TooltipCard } from "@/components/ui/tooltip-card";
import { chargerLabel, formatDay, formatFault, formatWeekday, plural } from "@/lib/format";
import { severityWords, type TrendDay } from "@/lib/station";
import { weekdayOf } from "@/lib/time";
import type { Interval } from "@/lib/types";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export const PLOT_LEFT = 32;
export const PLOT_RIGHT = 16;
const axisText = { fill: "var(--color-muted)", fontSize: 12 };

interface TrendChartProps {
  days: TrendDay[];
  range: Interval;
  name: string;
}

/** Left and right arrow keys move the tooltip, which Recharts handles once the chart has focus. */
export function TrendChart({ days, range, name }: TrendChartProps) {
  const reduced = useReducedMotion();
  // The line is there at once when the page opens, and only moves when the dates change.
  const [firstRange] = useState(range);
  // About six labels, however long the range is.
  const step = Math.ceil(days.length / 6);
  const ticks = days.filter((_, i) => i % step === 0).map((d) => d.noon);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={days} margin={{ top: 8, right: PLOT_RIGHT, bottom: 0, left: 0 }}
        aria-label={`Sessions each day at ${name}. Use the arrow keys to read each day.`}>
        <XAxis dataKey="noon" type="number" domain={[range.start, range.end]} ticks={ticks} tickFormatter={formatDay}
          tick={axisText} tickLine={false} axisLine={{ stroke: "var(--color-line)" }} height={24} interval={0} />
        <YAxis width={PLOT_LEFT} domain={[0, "auto"]} allowDecimals={false} tickCount={3}
          tick={axisText} tickLine={false} axisLine={false} />
        <Tooltip cursor={{ stroke: "var(--color-line)" }} isAnimationActive={false}
          content={({ active, payload }) => (active && payload?.[0] ? <DayCard day={payload[0].payload as TrendDay} /> : null)} />
        {/* The tint is honest here because this axis starts at zero. */}
        <Area dataKey="sessions" type="linear" stroke="var(--color-ink)" strokeWidth={2} fill="var(--color-ink)" fillOpacity={0.07}
          dot={days.length === 1} activeDot={{ r: 4, fill: "var(--color-ink)", stroke: "var(--color-surface)", strokeWidth: 2 }}
          isAnimationActive={!reduced && range !== firstRange} animationDuration={250} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function DayCard({ day }: { day: TrendDay }) {
  return (
    <TooltipCard value={plural(day.sessions, "session")}>
      <span className="block">{formatWeekday(weekdayOf(day.day), "long")}, {formatDay(day.day)}</span>
      {day.reported.map((fault) => (
        <span key={fault.id} className="block">{chargerLabel(fault.chargerId)}: {formatFault(fault.code)}, {severityWords(fault)}</span>
      ))}
    </TooltipCard>
  );
}
