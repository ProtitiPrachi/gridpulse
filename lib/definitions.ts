import { DAY, HOUR } from "./time";
import type { Interval, Severity } from "./types";

/**
 * "Now" is the end of the export's stated period, never the real clock.
 * It is also not the latest timestamp: two faults carry fix times after the export ended.
 */
export const nowOf = (window: Interval): number => window.end;

/** This week is the 7 days up to now; last week is the 7 before. Both hold one of each weekday. */
export const WEEK_MS = 7 * DAY;

/** Silent means no session has started. Under a day is normal: overnight lulls reach most chargers. */
export const SILENT_MIN_HOURS = 24;

/** A charger must also be quiet for 1.5 times its own longest earlier gap, so slow chargers get more patience. */
export const SILENT_GAP_FACTOR = 1.5;

/** With less than a week of history a charger's longest gap says little, so nothing is called silent. */
export const SILENT_MIN_HISTORY_MS = 7 * DAY;

/** Usual daily revenue is averaged over two weeks, so each weekday counts twice. */
export const BASELINE_MS = 14 * DAY;

/** Demand is counted in two-hour blocks: fine enough to show the evening peak, coarse enough to read. */
export const BLOCK_MS = 2 * HOUR;
export const BLOCKS_PER_DAY = 12;

/** Worst first. */
export const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
