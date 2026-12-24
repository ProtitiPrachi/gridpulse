"use client";

import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatNumber, formatPercent, joinWords } from "@/lib/format";
import { areaCapacity } from "@/lib/metrics";
import { axisBounds, capacityRows, emptyMessage, rangeNote, whereTitle, type CapacityRow } from "@/lib/overview";
import { stoppedBefore } from "@/lib/status";
import { useDashboard, useHasSessions } from "@/lib/use-dashboard";
import { ChartCaption, ChartPanel } from "./chart-panel";

/**
 * Where chargers stand unused: one dot per area, or per station when one area is chosen. Dots, not bars, because
 * the shares are close together: a dot shows position, so the scale may start above zero and make them tell apart.
 */
export function WhereChart() {
  const { ds, stations, filters, filtered, href, clearFilters } = useDashboard();
  const hasSessions = useHasSessions();
  const { area, range } = filters;
  const rows = useMemo(() => capacityRows(areaCapacity(stations, range), range, area), [stations, range, area]);

  if (!hasSessions) {
    return (
      <ChartPanel title="No spare capacity to show">
        <EmptyNote message={emptyMessage(area, range)} onClear={filtered ? clearFilters : undefined} />
      </ChartPanel>
    );
  }

  // A station that stopped selling looks unused. Over the whole month that hardly shows; over a few days it does.
  const stopped = filtered ? stations.filter((s) => stoppedBefore(ds, s, range.end) !== null) : [];
  const [low, high] = axisBounds(rows.map((row) => (1 - row.utilization) * 100));

  return (
    <ChartPanel title={whereTitle(rows)}>
      <ChartCaption chartKey={<span className="lg:max-xl:hidden">Hours a day</span>}>
        Time unused{rangeNote(range, ds.window)}
      </ChartCaption>
      <ul className="mt-2 grid grid-cols-[auto_1fr_auto_auto] gap-x-3">
        {rows.map((row) => (
          <CapacityDot key={row.id} row={row} place={((1 - row.utilization) * 100 - low) / (high - low)}
            to={area ? href(`/stations/${row.id}`) : href("/", { area: row.id, station: null })} />
        ))}
        <li aria-hidden="true" className="col-start-2 flex justify-between text-xs text-muted">
          <span>{low}%</span><span>{high}%</span>
        </li>
      </ul>
      {stopped.length > 0 && (
        <p className="mt-1 text-xs text-muted">{joinWords(stopped.map((s) => s.name))} stopped selling.</p>
      )}
    </ChartPanel>
  );
}

/** A row leads one step closer: an area to its stations, a station to its page. */
function CapacityDot({ row, place, to }: { row: CapacityRow; place: number; to: string }) {
  return (
    <li className="col-span-4 grid grid-cols-subgrid">
      <Link href={to} title={`${formatNumber(row.idleHoursPerDay)} unused charger hours a day`}
        className="col-span-4 grid h-5 grid-cols-subgrid items-center rounded-sm text-xs hover:bg-ground tap:h-11">
        <span>{row.name}</span>
        <span aria-hidden="true" className="relative h-px bg-line">
          <span className="draw morph absolute top-1/2 size-2.5 -translate-1/2 rounded-full bg-demand-4"
            style={{ left: `${place * 100}%`, "--delay": "1000ms" } as CSSProperties} />
        </span>
        <span className="text-right font-semibold">{formatPercent(1 - row.utilization, 1)}</span>
        {/* The share says which area is quietest, the hours how much there is to fill. No room for both in a narrow panel. */}
        <span className="text-right text-muted lg:max-xl:hidden">{formatNumber(row.idleHoursPerDay)}</span>
      </Link>
    </li>
  );
}
