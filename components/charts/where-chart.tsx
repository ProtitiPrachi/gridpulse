"use client";

import { useMemo, type CSSProperties } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatPercent } from "@/lib/format";
import { areaCapacity, sessionsIn } from "@/lib/metrics";
import { capacityRows, emptyMessage, rangeNote, whereTitle, type CapacityRow } from "@/lib/overview";
import { stationHealth } from "@/lib/status";
import { useDashboard } from "@/lib/use-dashboard";
import { CapacityList } from "./capacity-list";
import { ChartCaption, ChartPanel } from "./chart-panel";

const SHOWN = 3;

/** Where chargers stand unused: the three least used areas, or stations when one area is chosen. */
export function WhereChart() {
  const { ds, stations, filters, filtered, clearFilters } = useDashboard();
  const { area, range } = filters;
  const rows = useMemo(() => capacityRows(areaCapacity(stations, range), range, area), [stations, range, area]);
  const silent = stations.filter((s) => stationHealth(ds, s).offline).length;
  const hasSessions = useMemo(
    () => sessionsIn(ds, stations.map((s) => s.id), range).length > 0,
    [ds, stations, range],
  );

  if (!hasSessions) {
    return (
      <ChartPanel title="No spare capacity to show">
        <EmptyNote message={emptyMessage(area, range)} onClear={filtered ? clearFilters : undefined} />
      </ChartPanel>
    );
  }

  return (
    <ChartPanel title={whereTitle(rows)}>
      <ChartCaption>
        <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-4 rounded-sm bg-demand-1" />
        Time unused{rangeNote(range, ds.window)}
      </ChartCaption>
      <ul className="mt-3 grid gap-3">
        {rows.slice(0, SHOWN).map((row) => <CapacityBar key={row.id} row={row} />)}
      </ul>
      <CapacityList rows={rows} kind={area ? "station" : "area"} silent={silent} />
    </ChartPanel>
  );
}

/** Full width is all of the charger time there. Dark is in use, as in the heatmap. */
function CapacityBar({ row }: { row: CapacityRow }) {
  return (
    <li>
      <p className="flex justify-between gap-4">
        <span>{row.name}</span>
        <strong className="font-semibold">{formatPercent(1 - row.utilization, 1)}</strong>
      </p>
      <div aria-hidden="true" className="draw mt-1 flex h-3 gap-0.5" style={{ "--delay": "1000ms" } as CSSProperties}>
        <span className="morph rounded-sm bg-demand-1" style={{ width: `${(1 - row.utilization) * 100}%` }} />
        <span className="flex-1 rounded-sm bg-demand-4" />
      </div>
    </li>
  );
}
