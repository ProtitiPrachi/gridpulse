import { formatBlock, formatPercent, formatRange, formatWeekday } from "./format";
import type { Slot } from "./demand";
import type { AreaCapacity, DayPoint } from "./metrics";
import { duringRange } from "./station";
import { DAY } from "./time";
import type { Interval } from "./types";

/* Titles and scales for the three charts on the overview. The numbers come from metrics.ts. */

/** A change smaller than this reads as "level". */
const LEVEL = 0.005;

export type Direction = "up" | "down" | "level";

/** `before` names the earlier period: "last week", or "the 5 days before". */
export function weekTitle(change: number | null, before = "last week"): { text: string; direction: Direction } {
  if (change === null) return { text: `No revenue ${before}`, direction: "level" };
  if (Math.abs(change) < LEVEL) return { text: `Revenue level with ${before}`, direction: "level" };
  const direction = change > 0 ? "up" : "down";
  return { text: `Revenue ${direction} ${formatPercent(Math.abs(change), 1)} on ${before}`, direction };
}

export interface WeekRow {
  current: DayPoint;
  /** null when the data has no earlier days to compare with. */
  previous: DayPoint | null;
}

/** Puts the same day of both periods in one row, so the two lines share an axis. */
export const weekRows = (current: DayPoint[], previous: DayPoint[] | null): WeekRow[] =>
  current.map((point, i) => ({ current: point, previous: previous?.[i] ?? null }));

/** 47,000 to 50,000: the next 1, 2 or 5 followed by zeros. */
function roundStep(size: number): number {
  const power = 10 ** Math.floor(Math.log10(size));
  return ([1, 2, 5].find((n) => n * power >= size) ?? 10) * power;
}

/**
 * Lowest and highest value of the revenue axis, rounded outwards. It does not start at zero, because
 * from zero both weeks are one flat stroke; the chart prints both ends so nobody is misled.
 */
export function axisBounds(values: number[]): [number, number] {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const step = roundStep((high - low) / 2 || high || 1);
  return [Math.floor(low / step) * step, Math.ceil(high / step) * step];
}

/** Moves two label positions apart, evenly, until they are at least `gap` from each other. */
export function spreadLabels(a: number, b: number, gap: number): [number, number] {
  const push = Math.max(0, gap - Math.abs(a - b)) / 2;
  return a <= b ? [a - push, b + push] : [a + push, b - push];
}

export function whenTitle(slot: Slot): string {
  const hours = formatBlock(slot.block);
  return slot.weekday === null ? `Busiest from ${hours}` : `Busiest on ${formatWeekday(slot.weekday, "long")}, ${hours}`;
}

/** The dark end of a demand scale: the busiest value, rounded up to the next 5%. */
export function scaleTop(cells: { utilization: number }[]): number {
  const busiest = Math.max(0, ...cells.map((c) => c.utilization));
  return Math.max(1, Math.ceil(busiest * 20)) / 20;
}

/** Which of six equal colour steps a value falls in, 0 (quiet) to 5 (busy). */
export const demandLevel = (utilization: number, top: number): number =>
  Math.min(5, Math.floor((utilization / top) * 6));

export interface CapacityRow {
  id: string;
  name: string;
  /** Share of charger time in use, 0 to 1. */
  utilization: number;
  /** Unused charger hours on an average day. */
  idleHoursPerDay: number;
}

/** The rows of the "Where" chart: areas, or the stations of the one area in scope. Least used first. */
export function capacityRows(areas: AreaCapacity[], range: Interval, area: string | null): CapacityRow[] {
  if (area === null) {
    const days = (range.end - range.start) / DAY;
    return areas.map((a) => ({
      id: a.area, name: a.area, utilization: a.utilization, idleHoursPerDay: a.idleChargerHours / days,
    }));
  }
  return areas.flatMap((a) => a.stations).map(({ station, utilization }) => ({
    id: station.id, name: station.name, utilization, idleHoursPerDay: (1 - utilization) * station.chargers.length * 24,
  }));
}

/** Names the filters that left a chart empty: "No sessions in Uttara from 6 Dec to 8 Dec." */
export function emptyMessage(area: string | null, range: Interval): string {
  return `No sessions ${area ? `in ${area} ` : ""}${duringRange(range)}.`;
}

/** Added to a chart's caption when it does not cover the whole export: ", 13 Dec to 19 Dec". */
export const rangeNote = (range: Interval, all: Interval): string =>
  range.start === all.start && range.end === all.end ? "" : `, ${formatRange(range)}`;

/** Names both ends, so the chart says where demand is highest as well as where capacity is unused. */
export const whereTitle = (rows: CapacityRow[]): string =>
  rows.length === 1 ? `${rows[0].name}, share unused` : `${rows[0].name} most unused, ${rows[rows.length - 1].name} least`;
