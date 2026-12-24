import { WEEK_MS } from "./definitions";
import { DAY, HOUR } from "./time";
import type { Dataset, Interval, Station } from "./types";
import { chargersOf, sessionsIn, utilization } from "./usage";

export interface Totals {
  revenue: number;
  sessions: number;
  kwh: number;
  /** Occupied charger-hours over available charger-hours, 0 to 1. Downtime is not removed. */
  utilization: number;
}

export interface DayPoint {
  day: number;
  revenue: number;
  sessions: number;
  kwh: number;
}

export interface AreaCapacity {
  area: string;
  utilization: number;
  idleChargerHours: number;
  chargers: number;
  /** Least used first. */
  stations: { station: Station; utilization: number }[];
}

export const thisWeek = (ds: Dataset): Interval => ({ start: ds.now - WEEK_MS, end: ds.now });
export const lastWeek = (ds: Dataset): Interval => ({ start: ds.now - 2 * WEEK_MS, end: ds.now - WEEK_MS });

/**
 * What the revenue chart compares: the chosen days with as many days just before them, or this week with last
 * week when no dates are chosen. `previous` is null when the data does not reach back that far.
 */
export function comparedPeriods(ds: Dataset, range: Interval): { current: Interval; previous: Interval | null } {
  if (range.start === ds.window.start && range.end === ds.window.end) return { current: thisWeek(ds), previous: lastWeek(ds) };
  const previous = { start: range.start - (range.end - range.start), end: range.start };
  return { current: range, previous: previous.start >= ds.window.start ? previous : null };
}

/** Relative change, or null when there is nothing to compare with. */
export const change = (current: number, previous: number): number | null =>
  previous === 0 ? null : (current - previous) / previous;

const idsOf = (stations: Station[]): string[] => stations.map((s) => s.id);

export function totals(ds: Dataset, stations: Station[], range: Interval): Totals {
  const result: Totals = { revenue: 0, sessions: 0, kwh: 0, utilization: utilization(chargersOf(stations), range) };
  for (const s of sessionsIn(ds, idsOf(stations), range)) {
    result.revenue += s.revenue;
    result.sessions += 1;
    result.kwh += s.kwh;
  }
  return result;
}

/** One point per day in the range, including days with no sessions. */
export function daily(ds: Dataset, stations: Station[], range: Interval): DayPoint[] {
  const count = Math.round((range.end - range.start) / DAY);
  const points = Array.from({ length: count }, (_, i): DayPoint => ({
    day: range.start + i * DAY, revenue: 0, sessions: 0, kwh: 0,
  }));
  for (const s of sessionsIn(ds, idsOf(stations), range)) {
    const point = points[Math.floor((s.start - range.start) / DAY)];
    point.revenue += s.revenue;
    point.sessions += 1;
    point.kwh += s.kwh;
  }
  return points;
}

/** Unused charger time by area, most unused first. Every station counts, also one that has stopped selling. */
export function areaCapacity(stations: Station[], range: Interval): AreaCapacity[] {
  return [...Map.groupBy(stations, (s) => s.area)]
    .map(([area, members]): AreaCapacity => {
      const chargers = chargersOf(members);
      const used = utilization(chargers, range);
      return {
        area,
        utilization: used,
        idleChargerHours: (1 - used) * chargers.length * ((range.end - range.start) / HOUR),
        chargers: chargers.length,
        stations: members
          .map((station) => ({ station, utilization: utilization(station.chargers, range) }))
          .sort((a, b) => a.utilization - b.utilization),
      };
    })
    .sort((a, b) => a.utilization - b.utilization);
}
