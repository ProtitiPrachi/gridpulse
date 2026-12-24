"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatRange, formatTaka } from "@/lib/format";
import { change, comparedPeriods, daily, thisWeek, totals } from "@/lib/metrics";
import { emptyMessage, weekRows, weekTitle } from "@/lib/overview";
import { useDashboard } from "@/lib/use-dashboard";
import { ChartPanel } from "./chart-panel";
import { WeekLines } from "./week-lines";

const ARROW = { up: ArrowUp, down: ArrowDown, level: null };

/** Revenue in the chosen days against the days before them. With no dates chosen: this week against last week. */
export function WeekChart() {
  const { ds, stations, filters, clearFilters } = useDashboard();
  const { range, area } = filters;
  const { period, now, before, rows } = useMemo(() => {
    const { current, previous } = comparedPeriods(ds, range);
    return {
      period: current,
      now: totals(ds, stations, current),
      before: previous && totals(ds, stations, previous),
      rows: weekRows(daily(ds, stations, current), previous && daily(ds, stations, previous)),
    };
  }, [ds, stations, range]);

  if (now.sessions + (before?.sessions ?? 0) === 0) {
    return (
      <ChartPanel title="No revenue to compare">
        <EmptyNote message={emptyMessage(area, period)} onClear={clearFilters} />
      </ChartPanel>
    );
  }

  const isThisWeek = period.start === thisWeek(ds).start && period.end === ds.now;
  const beforeName = isThisWeek ? "last week" : rows.length === 1 ? "the day before" : `the ${rows.length} days before`;
  const { text, direction } = before
    ? weekTitle(change(now.revenue, before.revenue), beforeName)
    : { text: `${formatTaka(now.revenue / rows.length)} a day on average`, direction: "level" as const };
  const Arrow = ARROW[direction];
  const [sign, amount] = [formatTaka(now.revenue).slice(0, 1), formatTaka(now.revenue).slice(1)];
  return (
    <ChartPanel title={<>{text}{Arrow && <Arrow size={18} aria-hidden="true" />}</>}>
      <p className="mt-1 text-4xl font-semibold">
        {/* Plex has no taka sign, and the fallback looks too heavy at this size. */}
        <span className="mr-0.5 text-2xl font-normal">{sign}</span>{amount}
        <span className="ml-2 text-xs font-normal tracking-normal text-muted">{formatRange(period)}</span>
      </p>
      <WeekLines key={`${period.start}-${period.end}`} rows={rows} names={isThisWeek ? ["This week", "Last week"] : [rows.length === 1 ? "This day" : "These days", "Before"]} />
    </ChartPanel>
  );
}
