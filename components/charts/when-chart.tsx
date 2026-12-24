"use client";

import { useMemo, useState } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { dayShape, heatmap, peak } from "@/lib/demand";
import { formatWeekday } from "@/lib/format";
import { emptyMessage, rangeNote, whenTitle } from "@/lib/overview";
import { useDashboard } from "@/lib/use-dashboard";
import { ChartCaption, ChartPanel } from "./chart-panel";
import { HourBars } from "./hour-bars";

const DAYS = [null, 0, 1, 2, 3, 4, 5, 6];

/** When charging demand is highest: an average day, or the weekday that is chosen under the title. */
export function WhenChart() {
  const { ds, stations, filters, filtered, clearFilters } = useDashboard();
  const [picked, setPicked] = useState<number | null>(null);
  const cells = useMemo(() => heatmap(stations, filters.range), [stations, filters.range]);
  /** A short range may not hold every weekday. */
  const hasDay = (day: number | null) => day === null || cells.some((c) => c.weekday === day && c.days > 0);
  const weekday = hasDay(picked) ? picked : null;
  const hours = dayShape(cells, weekday);
  const busiest = peak(hours);

  if (busiest === null && weekday === null) {
    return (
      <ChartPanel title="No busy hours to show">
        <EmptyNote message={emptyMessage(filters.area, filters.range)} onClear={filtered ? clearFilters : undefined} />
      </ChartPanel>
    );
  }

  return (
    <ChartPanel title={busiest === null ? "No sessions on this day" : whenTitle({ weekday, block: busiest })}>
      <ChartCaption>Charger time in use{rangeNote(filters.range, ds.window)}</ChartCaption>
      <div role="group" aria-label="Day of the week" className="mt-3 grid grid-cols-8 gap-0.5 rounded-lg bg-ground p-0.5">
        {DAYS.map((day) => (
          <button key={day} type="button" aria-pressed={day === weekday} disabled={!hasDay(day)} onClick={() => setPicked(day)}
            aria-label={day === null ? "All days" : formatWeekday(day, "long")}
            className="h-7 rounded-md text-xs text-muted hover:text-ink disabled:opacity-40 aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-panel tap:h-11">
            {day === null ? "All" : formatWeekday(day)}
          </button>
        ))}
      </div>
      <HourBars hours={hours} busiest={busiest} weekday={weekday} />
    </ChartPanel>
  );
}
