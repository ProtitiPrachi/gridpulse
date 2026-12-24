"use client";

import { useMemo } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatRange } from "@/lib/format";
import { duringRange, trendDays, trendTitle } from "@/lib/station";
import { stoppedBefore } from "@/lib/status";
import type { Severity, Station } from "@/lib/types";
import { faultsIn } from "@/lib/usage";
import { useDashboard } from "@/lib/use-dashboard";
import { FaultLanes } from "./fault-lanes";
import { FaultMark } from "./fault-mark";
import { PLOT_LEFT, PLOT_RIGHT, TrendChart } from "./trend-chart";

/** Medium and low share one mark, so they share one entry in the key. */
const KEY: { severity: Severity; matches: Severity[]; word: string }[] = [
  { severity: "critical", matches: ["critical"], word: "Critical fault" },
  { severity: "high", matches: ["high"], word: "High" },
  { severity: "low", matches: ["medium", "low"], word: "Medium or low" },
];

export function TrendPanel({ station }: { station: Station }) {
  const { ds, filters, filtered, clearFilters } = useDashboard();
  const { range } = filters;
  const days = useMemo(() => trendDays(ds, station, range), [ds, station, range]);
  const faults = useMemo(() => faultsIn(ds, [station.id], range), [ds, station, range]);
  const empty = days.every((d) => d.sessions === 0);

  return (
    <section aria-labelledby="trend-title" className="flex min-w-0 flex-col p-6 lg:col-span-2 lg:min-h-80">
      <h2 id="trend-title" className="text-lg font-semibold">{trendTitle(days, stoppedBefore(ds, station, range.end))}</h2>
      <div className="flex flex-wrap items-center gap-x-4 text-xs text-muted">
        <span>Sessions each day, {formatRange(range)}</span>
        {KEY.filter((k) => faults.some((f) => k.matches.includes(f.severity))).map((k) => (
          <span key={k.word} className="flex items-center gap-1"><FaultMark severity={k.severity} />{k.word}</span>
        ))}
      </div>
      {/* The chart fills whatever height the lanes below leave free. */}
      <div className="relative mt-4 min-h-40 flex-1">
        <div className="absolute inset-0">
          {empty
            ? <EmptyNote message={`No sessions ${duringRange(range)}.`} onClear={filtered ? clearFilters : undefined} />
            : <TrendChart days={days} range={range} name={station.name} />}
        </div>
      </div>
      <FaultLanes faults={faults} range={range} now={ds.now} left={PLOT_LEFT} right={PLOT_RIGHT} />
    </section>
  );
}
