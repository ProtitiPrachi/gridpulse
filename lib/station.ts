import { SEVERITY_RANK } from "./definitions";
import { formatDay, formatRange, plural } from "./format";
import { daily } from "./metrics";
import { isOpenAt, rankStations, type StationHealth } from "./status";
import { DAY } from "./time";
import type { Dataset, Fault, Interval, Issue, IssueKind, Session, Station } from "./types";
import { faultsIn } from "./usage";

/** "from 6 Dec to 8 Dec", or "on 6 Dec" for a single day, to finish a sentence like "No sessions ...". */
export const duringRange = (range: Interval): string =>
  `${range.end - range.start > DAY ? "from" : "on"} ${formatRange(range)}`;

/** "critical", or "low severity", because a lone "low" says little. */
export const severityWords = ({ severity }: Fault): string =>
  severity === "critical" ? severity : `${severity} severity`;

export interface Place {
  health: StationHealth;
  previous: StationHealth | null;
  next: StationHealth | null;
}

/**
 * A station and its neighbours, most urgent first, among the stations the area filter leaves.
 * A station outside that area is placed among all of them, so it is never a dead end. Null for an unknown id.
 */
export function placeInOrder(ds: Dataset, filtered: StationHealth[], stationId: string): Place | null {
  if (!ds.stationById.has(stationId)) return null;
  const inFilter = filtered.some((h) => h.station.id === stationId);
  const order = inFilter ? filtered : rankStations(ds, ds.stations);
  const index = order.findIndex((h) => h.station.id === stationId);
  return { health: order[index], previous: order[index - 1] ?? null, next: order[index + 1] ?? null };
}

/** The overview with its filters kept and this station open on the map. */
export function overviewLink(href: string, stationId: string): string {
  const [path, search] = href.split("?");
  const params = new URLSearchParams(search);
  params.set("station", stationId);
  return `${path}?${params}`;
}

export interface FaultEntry {
  fault: Fault;
  openNow: boolean;
  /** Reported after the chosen dates. Listed anyway, because it still needs somebody. */
  outsideRange: boolean;
}

/** Faults open at any time in the range, plus every fault that is open now. Open ones first, worst first; then newest first. */
export function faultHistory(ds: Dataset, stationId: string, range: Interval): FaultEntry[] {
  const inRange = new Set(faultsIn(ds, [stationId], range));
  return ds.faults
    .filter((f) => f.stationId === stationId && (inRange.has(f) || isOpenAt(f, ds.now)))
    .map((fault) => ({ fault, openNow: isOpenAt(fault, ds.now), outsideRange: !inRange.has(fault) }))
    .sort((a, b) => Number(b.openNow) - Number(a.openNow)
      || (a.openNow ? SEVERITY_RANK[a.fault.severity] - SEVERITY_RANK[b.fault.severity] : 0)
      || b.fault.reportedAt - a.fault.reportedAt);
}

export interface TrendDay {
  day: number;
  /** Midday, where the day's point is drawn, so faults can sit at their own time of day around it. */
  noon: number;
  sessions: number;
  /** Faults reported that day. */
  reported: Fault[];
}

export function trendDays(ds: Dataset, station: Station, range: Interval): TrendDay[] {
  const faults = ds.faults.filter((f) => f.stationId === station.id);
  return daily(ds, [station], range).map(({ day, sessions }) => ({
    day,
    noon: day + DAY / 2,
    sessions,
    reported: faults.filter((f) => f.reportedAt >= day && f.reportedAt < day + DAY),
  }));
}

export type SortKey = "start" | "charger" | "minutes" | "kwh" | "revenue" | "payment";
export interface Sort {
  key: SortKey;
  descending: boolean;
}

export const minutesOf = (session: Session): number => Math.round((session.end - session.start) / 60_000);

const SORT_VALUE: Record<SortKey, (session: Session) => number | string> = {
  start: (s) => s.start,
  charger: (s) => s.chargerId,
  minutes: minutesOf,
  kwh: (s) => s.kwh,
  revenue: (s) => s.revenue,
  payment: (s) => s.payment,
};

/** Equal values keep the newest session first, whichever way the column runs. */
export function sortSessions(sessions: Session[], { key, descending }: Sort): Session[] {
  const value = SORT_VALUE[key];
  return sessions.toSorted((a, b) => {
    const [x, y] = [value(a), value(b)];
    if (x === y) return b.start - a.start;
    return x < y === descending ? 1 : -1;
  });
}

const TAGS: Record<IssueKind, string> = {
  duplicate: "Copy left out",
  "negative-energy": "Energy sign corrected",
  "zero-duration": "No charging time",
  "missing-revenue": "Amount worked out",
  "future-fix": "Fix date after this data",
};

/** What was odd about each record of a station, by record id, in a few words and in full. */
export function recordNotes(issues: Issue[], stationId: string): Map<string, { tag: string; reason: string }[]> {
  const notes = new Map<string, { tag: string; reason: string }[]>();
  for (const { kind, recordId, reason, stationId: owner } of issues) {
    if (owner !== stationId) continue;
    notes.set(recordId, [...(notes.get(recordId) ?? []), { tag: TAGS[kind], reason }]);
  }
  return notes;
}

/** The finding above the trend: when the sessions stopped, or how many there are on a usual day. */
export function trendTitle(days: TrendDay[], stoppedAt: number | null): string {
  const total = days.reduce((sum, d) => sum + d.sessions, 0);
  if (total === 0) return "Sessions each day";
  if (stoppedAt !== null) return `No sessions since ${formatDay(stoppedAt)}`;
  const mean = Math.round(total / days.length);
  return mean === 0 ? "Less than one session a day" : `About ${plural(mean, "session")} a day`;
}
