"use client";

import { useMemo, type CSSProperties } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatPercent } from "@/lib/format";
import { areaCapacity, sessionsIn } from "@/lib/metrics";
import { capacityRows, emptyMessage, rangeNote, type CapacityRow } from "@/lib/overview";
import { useDashboard } from "@/lib/use-dashboard";
import { CapacityList } from "./capacity-list";
import { ChartCaption, ChartPanel } from "./chart-panel";

const SHOWN = 3;

/** Where chargers stand unused: the three least used areas, or stations when one area is chosen. */
export function WhereChart() {
  const { ds, stations, filters, filtered, clearFilters } = useDashboard();
  const { area, range } = filters;
  const { rows, silent } = useMemo(() => {
    const areas = areaCapacity(ds, stations, range);
    const counted = areas.reduce((sum, a) => sum + a.stations.length, 0);
    return { rows: capacityRows(areas, range, area), silent: stations.length - counted };
  }, [ds, stations, range, area]);
  const hasSessions = useMemo(
    () => sessionsIn(ds, stations.map((s) => s.id), range).length > 0,
    [ds, stations, range],
  );

  if (!hasSessions || rows.length === 0) {
    const message = hasSessions ? `Every station in ${area ?? "the network"} is out of service.` : emptyMessage(area, range);
    return (
      <ChartPanel title="No spare capacity to show">
        <EmptyNote message={message} onClear={filtered ? clearFilters : undefined} />
      </ChartPanel>
    );
  }

  return (
    <ChartPanel title={`${rows[0].name} has the most spare capacity`}>
      <ChartCaption>
        <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-4 rounded-sm bg-demand-1" />
        Charger time unused{rangeNote(range, ds.window)}
      </ChartCaption>
      <ul className="mt-3 grid gap-3">
        {rows.slice(0, SHOWN).map((row, index) => <CapacityBar key={row.id} row={row} first={index === 0} />)}
      </ul>
      <CapacityList rows={rows} kind={area ? "station" : "area"} silent={silent} />
    </ChartPanel>
  );
}

/** Full width is all of the charger time there. Dark is in use, as in the heatmap. Only the first row repeats the unit. */
function CapacityBar({ row, first }: { row: CapacityRow; first: boolean }) {
  return (
    <li>
      <p className="flex justify-between gap-4">
        <span>{row.name}</span>
        <strong className="font-semibold">{formatPercent(1 - row.utilization, 1)}{first && " unused"}</strong>
      </p>
      <div aria-hidden="true" className="draw mt-1 flex h-3 gap-0.5" style={{ "--delay": "1000ms" } as CSSProperties}>
        <span className="morph rounded-sm bg-demand-1" style={{ width: `${(1 - row.utilization) * 100}%` }} />
        <span className="flex-1 rounded-sm bg-demand-4" />
      </div>
    </li>
  );
}
