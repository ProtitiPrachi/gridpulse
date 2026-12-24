"use client";

import { useMemo } from "react";
import { placeInOrder } from "@/lib/station";
import { useDashboard } from "@/lib/use-dashboard";
import { ChargersPanel } from "./chargers-panel";
import { FaultTimeline } from "./fault-timeline";
import { SessionsPanel } from "./sessions-panel";
import { StationHeader } from "./station-header";
import { TrendPanel } from "./trend-panel";
import { UnknownStation } from "./unknown-station";

/** One station. The date range changes the trend, the faults and the sessions. Health is always now. */
export function StationView({ id }: { id: string }) {
  const { ds, ranked, href, filters } = useDashboard();
  const place = useMemo(() => placeInOrder(ds, ranked, id), [ds, ranked, id]);

  if (!place) return <UnknownStation id={id} stations={ds.stations} backHref={href("/")} />;
  const { station } = place.health;
  // A new key starts the table again at its first 25 rows when the station or the dates change.
  const scope = `${station.id}-${filters.range.start}-${filters.range.end}`;

  return (
    <div className="mx-auto grid max-w-[1440px] gap-4 px-6 pb-6">
      <StationHeader place={place} href={href} />
      <ChargersPanel key={station.id} health={place.health} />
      <div className="grid rounded-panel border border-line bg-surface lg:grid-cols-3">
        <TrendPanel station={station} />
        <FaultTimeline station={station} />
      </div>
      <SessionsPanel key={scope} station={station} />
    </div>
  );
}
