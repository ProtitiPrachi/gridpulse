export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** Dhaka wall-clock string ("2026-12-19" or "2026-12-19T08:00:00") to epoch ms, read as UTC. See types.ts. */
export const parseLocal = (value: string): number =>
  Date.parse(value.length === 10 ? `${value}T00:00:00Z` : `${value}Z`);

/** Epoch ms to "YYYY-MM-DD". */
export const toDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/** 0 is Sunday, 6 is Saturday. */
export const weekdayOf = (ms: number): number => new Date(ms).getUTCDay();
