"use client";

import { useCallback, useMemo, useState } from "react";
import { stationDemand } from "@/lib/demand";
import { formatPercent, plural } from "@/lib/format";
import {
  cameraOn, fitCamera, placeLabels, project, spreadRings, type Camera, type Ring, type Size,
} from "@/lib/map-layout";
import type { Station } from "@/lib/types";
import { useDashboard } from "@/lib/use-dashboard";
import { BaseMap } from "./base-map";
import { DemandLegend, RingKey, ViewSwitch } from "./map-controls";
import { MapMarks, type Mark } from "./map-marks";
import { demandLevel } from "@/lib/overview";
import { circleRadius, demandScale, markId, markLabel, RING_LOOK } from "./mark-look";
import { StationCard } from "./station-card";

const EDGE = 44;
/** Closer than this, one area would lose the streets around it. */
const AREA_ZOOM = 13.5;
const STATION_ZOOM = 12.5;
/** On a narrow map the card covers the lower half, so the chosen station sits this far above the middle. */
const NARROW = 700;
const CARD_LIFT = 70;

/** The hero map: every station in view, sized by urgency or by demand. Fills its parent. */
export function StationMap() {
  const [frame, size] = useSize();
  return (
    <div ref={frame} className="relative isolate h-full w-full overflow-clip bg-map-land">
      {size && size.width > 0 && size.height > 0 && <SizedMap size={size} />}
    </div>
  );
}

function SizedMap({ size }: { size: Size }) {
  const { ds, filters, stations, ranked, view, slot, selected, href, setView, selectStation, selectSlot } = useDashboard();
  const [live, setLive] = useState<{ camera: Camera; moving: boolean } | null>(null);
  const [pickedHere, setPickedHere] = useState(false);

  const chosen = ranked.find(({ station }) => station.id === selected);
  const target = useTarget(stations, selected, size);
  // Until the map reports in, or if it never can, stations are drawn as if it were already there.
  const camera = live?.camera ?? target;

  const demand = useMemo(() => stationDemand(ds, stations, filters.range, slot), [ds, stations, filters.range, slot]);
  const scale = useMemo(() => demandScale(demand), [demand]);
  const showDemand = view === "demand";

  const usage = (id: string) => {
    const { sessions, utilization } = demand.get(id) ?? { sessions: 0, utilization: 0 };
    return `${plural(sessions, "session")}, ${formatPercent(utilization)} of charger time in use`;
  };

  const rings = ranked.map(({ station, status }): Ring => {
    const { size: ringSize, weight } = RING_LOOK[status];
    const r = showDemand ? circleRadius(demand.get(station.id)?.sessions ?? 0, scale) : ringSize / 2;
    return { id: station.id, area: station.area, ...project(station, camera, size), r, weight };
  });
  const placed = spreadRings(rings);
  const marks = ranked.map((health, index): Mark => {
    const { id } = health.station;
    return {
      health,
      place: placed[index],
      step: showDemand ? demandLevel(demand.get(id)?.utilization ?? 0, scale.utilization) : null,
      label: showDemand ? `${markLabel(health)} ${usage(id)}.` : markLabel(health),
      detail: showDemand ? usage(id) : health.shortReason,
    };
  });
  const top = ranked[0]?.station;
  const named = !showDemand && ranked[0]?.status !== "healthy" && top ? { id: top.id, name: top.name } : null;

  const onCamera = useCallback((next: Camera, moving: boolean) => setLive({ camera: next, moving }), []);
  const select = (id: string) => {
    setPickedHere(true);
    selectStation(id);
  };
  const close = () => {
    selectStation(null);
    if (selected) document.getElementById(markId(selected))?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className="absolute top-4 left-4 z-20 grid justify-items-start gap-2">
        <div className="flex gap-2">
          <ViewSwitch view={view} onChange={setView} />
          {!showDemand && <RingKey />}
        </div>
        {showDemand && <DemandLegend most={scale.sessions} top={scale.utilization} slot={slot} onClear={() => selectSlot(null)} />}
      </div>
      <MapMarks marks={marks} labels={placeLabels(placed, named)} size={size} selected={selected}
        moving={live?.moving ?? false} onSelect={select} />
      <BaseMap target={target} onCamera={onCamera}>
        {chosen && (
          <StationCard key={chosen.station.id} name={chosen.station.name}
            detail={showDemand ? usage(chosen.station.id) : chosen.reason}
            href={href(`/stations/${chosen.station.id}`)} takeFocus={pickedHere} onClose={close} />
        )}
      </BaseMap>
    </>
  );
}

/** Where the map belongs: on the chosen station, or else around every station in the filter. */
function useTarget(stations: Station[], selected: string | null, size: Size): Camera {
  return useMemo(() => {
    const everything = fitCamera(stations, size, EDGE, AREA_ZOOM);
    const chosen = stations.find((station) => station.id === selected);
    if (!chosen) return everything;
    return cameraOn(chosen, Math.max(everything.zoom, STATION_ZOOM), size.width < NARROW ? CARD_LIFT : 0);
  }, [stations, selected, size]);
}

function useSize() {
  const [size, setSize] = useState<Size | null>(null);
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setSize({ width: contentRect.width, height: contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}
