import type { Charger, Dataset, Fault, Interval, Session, Station } from "./types";

/** Sessions that started in the range, oldest first. */
export function sessionsIn(ds: Dataset, stationIds: Iterable<string>, range: Interval): Session[] {
  const ids = new Set(stationIds);
  return ds.sessions.filter((s) => s.start >= range.start && s.start < range.end && ids.has(s.stationId));
}

/** Faults that were open at any time in the range, newest first. */
export function faultsIn(ds: Dataset, stationIds: Iterable<string>, range: Interval): Fault[] {
  const ids = new Set(stationIds);
  return ds.faults.filter((f) =>
    ids.has(f.stationId) && f.reportedAt < range.end && (f.resolvedAt === null || f.resolvedAt > range.start));
}

export const chargersOf = (stations: Station[]): Charger[] => stations.flatMap((s) => s.chargers);

function busyMs(charger: Charger, range: Interval): number {
  let total = 0;
  for (const { start, end } of charger.busy) {
    if (start >= range.end) break;
    total += Math.max(0, Math.min(end, range.end) - Math.max(start, range.start));
  }
  return total;
}

export function utilization(chargers: Charger[], range: Interval): number {
  const available = chargers.length * (range.end - range.start);
  return available === 0 ? 0 : chargers.reduce((sum, c) => sum + busyMs(c, range), 0) / available;
}
