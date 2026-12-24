import { BLOCKS_PER_DAY } from "./definitions";
import type { Slot } from "./demand";
import { DAY, parseLocal, toDay, weekdayOf } from "./time";
import type { Dataset, Interval } from "./types";

export { toDay };

/** NaN for anything but a real "YYYY-MM-DD", which then fails every comparison. */
export const parseDay = (value: string | null): number =>
  value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && isRealDay(value) ? parseLocal(value) : NaN;

/** 31 November would quietly become 1 December, so the date has to read back the same. */
function isRealDay(value: string): boolean {
  const ms = parseLocal(value);
  return !Number.isNaN(ms) && toDay(ms) === value;
}

export interface Filters {
  /** null means every area. */
  area: string | null;
  range: Interval;
}

/** The last `days` days of the export, or all of it when it is shorter. */
export const presetRange = (ds: Dataset, days: number): Interval => ({
  start: Math.max(ds.window.start, ds.now - days * DAY),
  end: ds.now,
});

/** Reads filters from the URL. `to` is the last day included. Anything invalid falls back to the default. */
export function resolveFilters(
  raw: { area: string | null; from: string | null; to: string | null },
  ds: Dataset,
): Filters {
  const start = parseDay(raw.from);
  const end = parseDay(raw.to) + DAY;
  const valid = start >= ds.window.start && end <= ds.window.end && start < end;
  return {
    area: raw.area !== null && ds.areas.includes(raw.area) ? raw.area : null,
    range: valid ? { start, end } : { ...ds.window },
  };
}

/** The heatmap slot in the URL, or null when it does not exist or its weekday is not in the range. */
export function resolveSlot(weekday: number | null, block: number | null, range: Interval): Slot | null {
  if (block === null || !Number.isInteger(block) || block < 0 || block >= BLOCKS_PER_DAY) return null;
  if (weekday === null) return { weekday, block };
  for (let day = range.start; day < range.end; day += DAY) {
    if (weekdayOf(day) === weekday) return { weekday, block };
  }
  return null;
}

export const isDefault = (filters: Filters, ds: Dataset): boolean =>
  filters.area === null && filters.range.start === ds.window.start && filters.range.end === ds.window.end;
