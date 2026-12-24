"use client";

import { useMemo } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatPercent } from "@/lib/format";
import { heatmap, peak, sessionsIn } from "@/lib/metrics";
import { emptyMessage, rangeNote, scaleTop, whenTitle } from "@/lib/overview";
import { useDashboard } from "@/lib/use-dashboard";
import { ChartCaption, ChartPanel } from "./chart-panel";
import { Heatmap } from "./heatmap";
import { LEVEL_CLASS } from "@/components/ui/level-class";

/** When charging demand is highest, by weekday and two-hour block. */
export function WhenChart() {
  const { ds, stations, filters, filtered, clearFilters } = useDashboard();
  const cells = useMemo(() => heatmap(stations, filters.range), [stations, filters.range]);
  const hasSessions = useMemo(
    () => sessionsIn(ds, stations.map((s) => s.id), filters.range).length > 0,
    [ds, stations, filters.range],
  );
  const busiest = peak(cells);

  if (!hasSessions || !busiest) {
    return (
      <ChartPanel title="No busy hours to show">
        <EmptyNote message={emptyMessage(filters.area, filters.range)} onClear={filtered ? clearFilters : undefined} />
      </ChartPanel>
    );
  }

  const top = scaleTop(cells);
  const ramp = (
    <span className="flex items-center gap-1">
      0%
      <span className="flex overflow-hidden rounded-sm" aria-hidden="true">
        {LEVEL_CLASS.map((level) => <span key={level} className={`h-2 w-4 ${level}`} />)}
      </span>
      {formatPercent(top)}
    </span>
  );
  return (
    <ChartPanel title={whenTitle(busiest)}>
      <ChartCaption chartKey={ramp}>
        Charger time in use{rangeNote(filters.range, ds.window)}
      </ChartCaption>
      <Heatmap cells={cells} top={top} start={busiest} />
    </ChartPanel>
  );
}
