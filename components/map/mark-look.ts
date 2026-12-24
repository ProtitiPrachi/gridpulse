import type { Demand } from "@/lib/demand";
import { scaleTop } from "@/lib/overview";
import type { Status, StationHealth } from "@/lib/status";

/** Ring size on the map, and how firmly it holds its place when rings are pushed apart. */
export const RING_LOOK: Record<Status, { size: number; weight: number }> = {
  critical: { size: 36, weight: 4 },
  warning: { size: 22, weight: 2 },
  healthy: { size: 16, weight: 1 },
};

const LARGEST_CIRCLE = 20;
const SMALLEST_CIRCLE = 4;

/** What the demand circles are measured against. */
export interface DemandScale {
  /** Sessions at the busiest station. */
  sessions: number;
  /** Top of the colour ramp: the highest share in use, rounded up to the next 5%. */
  utilization: number;
}

export function demandScale(demand: Map<string, Demand>): DemandScale {
  const all = [...demand.values()];
  return {
    sessions: Math.max(1, ...all.map((d) => d.sessions)),
    utilization: scaleTop(all),
  };
}

/** Area, not radius, follows the number of sessions: twice the sessions is twice the ink. */
export const circleRadius = (sessions: number, scale: DemandScale): number =>
  Math.max(SMALLEST_CIRCLE, LARGEST_CIRCLE * Math.sqrt(sessions / scale.sessions));

/** Lets the hour bars bring the map back into view. */
export const MAP_ID = "map";

/** Lets the card give focus back to the ring it came from. */
export const markId = (stationId: string): string => `map-${stationId}`;

export const markLabel = ({ station, status, shortReason }: StationHealth): string =>
  `${station.name}, ${status}. ${shortReason}.`;
