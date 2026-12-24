"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatRange, formatTaka } from "@/lib/format";
import { change, daily, lastWeek, thisWeek, totals } from "@/lib/metrics";
import { rangeNote, weekRows, weekTitle } from "@/lib/overview";
import { useDashboard } from "@/lib/use-dashboard";
import { ChartPanel } from "./chart-panel";
import { WeekLines } from "./week-lines";

const ARROW = { up: ArrowUp, down: ArrowDown, level: null };

/** Revenue this week against last week. Always the last 14 days, whatever dates are chosen. */
export function WeekChart() {
  const { ds, stations, filters, clearFilters } = useDashboard();
  const { current, previous, rows } = useMemo(() => ({
    current: totals(ds, stations, thisWeek(ds)),
    previous: totals(ds, stations, lastWeek(ds)),
    rows: weekRows(daily(ds, stations, thisWeek(ds)), daily(ds, stations, lastWeek(ds))),
  }), [ds, stations]);

  if (current.sessions + previous.sessions === 0) {
    const place = filters.area ? ` in ${filters.area}` : "";
    return (
      <ChartPanel title="No revenue to compare">
        <EmptyNote message={`No sessions${place} this week or last week.`} onClear={filters.area ? clearFilters : undefined} />
      </ChartPanel>
    );
  }

  const { text, direction } = weekTitle(change(current.revenue, previous.revenue));
  const Arrow = ARROW[direction];
  const [sign, amount] = [formatTaka(current.revenue).slice(0, 1), formatTaka(current.revenue).slice(1)];
  return (
    <ChartPanel title={<>{text}{Arrow && <Arrow size={18} aria-hidden="true" />}</>}>
      <p className="mt-1 text-4xl font-semibold">
        {/* Plex has no taka sign, and the fallback looks too heavy at this size. */}
        <span className="mr-0.5 text-2xl font-normal text-muted">{sign}</span>{amount}
        {/* This chart does not follow the date filter, so it says which week it shows. */}
        {rangeNote(filters.range, ds.window) !== "" && (
          <span className="ml-2 text-xs font-normal tracking-normal text-muted">{formatRange(thisWeek(ds))}</span>
        )}
      </p>
      <WeekLines rows={rows} />
    </ChartPanel>
  );
}
