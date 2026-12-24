"use client";

import { useMemo } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { heatmap, peak } from "@/lib/demand";
import { emptyMessage, rangeNote, scaleTop, whenTitle } from "@/lib/overview";
import { useDashboard, useHasSessions } from "@/lib/use-dashboard";
import { ChartCaption, ChartPanel } from "./chart-panel";
import { Heatmap } from "./heatmap";
import { DemandRamp } from "@/components/ui/demand-ramp";

/** When charging demand is highest, by weekday and two-hour block. */
export function WhenChart() {
  const { ds, stations, filters, filtered, clearFilters } = useDashboard();
  const hasSessions = useHasSessions();
  const cells = useMemo(() => heatmap(stations, filters.range), [stations, filters.range]);
  const busiest = peak(cells);

  if (!hasSessions || !busiest) {
    return (
      <ChartPanel title="No busy hours to show">
        <EmptyNote message={emptyMessage(filters.area, filters.range)} onClear={filtered ? clearFilters : undefined} />
      </ChartPanel>
    );
  }

  const top = scaleTop(cells);
  return (
    <ChartPanel title={whenTitle(busiest)}>
      <ChartCaption chartKey={<DemandRamp top={top} />}>
        Time in use{rangeNote(filters.range, ds.window)}
      </ChartCaption>
      <Heatmap cells={cells} top={top} start={busiest} />
    </ChartPanel>
  );
}
