/**
 * The cleaned model the whole app reads.
 * Every timestamp is epoch milliseconds of Dhaka wall-clock time read as if it were UTC,
 * so results never depend on the viewer's time zone.
 */

/** Half-open: includes start, excludes end. Date ranges are always whole days. */
export interface Interval {
  start: number;
  end: number;
}

export type Severity = "critical" | "high" | "medium" | "low";

export interface Charger {
  id: string;
  /** Short label within its station, e.g. "C1". */
  label: string;
  stationId: string;
  /** As written in the export, e.g. "DC 50kW". */
  type: string;
  powerKw: number;
  /** Session start times, ascending. */
  starts: number[];
  /** Occupied time with overlapping sessions merged, ascending. */
  busy: Interval[];
}

export interface Station {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  openedOn: string;
  pricePerKwh: number;
  chargers: Charger[];
}

export type IssueKind = "duplicate" | "negative-energy" | "zero-duration" | "missing-revenue" | "future-fix";

export interface Session {
  id: string;
  chargerId: string;
  stationId: string;
  start: number;
  end: number;
  kwh: number;
  revenue: number;
  payment: string;
  issues: IssueKind[];
}

export interface Ticket {
  id: string;
  technician: string;
  status: "open" | "in_progress" | "closed";
  createdAt: number;
}

export interface Fault {
  id: string;
  chargerId: string;
  stationId: string;
  code: string;
  severity: Severity;
  reportedAt: number;
  /** null while the fault is open. */
  resolvedAt: number | null;
  ticket: Ticket | null;
}

/** One record that was excluded, corrected or flagged, and why, in plain language. */
export interface Issue {
  kind: IssueKind;
  recordId: string;
  stationId: string;
  action: "excluded" | "corrected" | "flagged";
  reason: string;
}

export interface Dataset {
  areas: string[];
  stations: Station[];
  stationById: Map<string, Station>;
  /** Ascending by start time. */
  sessions: Session[];
  /** Newest first. */
  faults: Fault[];
  window: Interval;
  now: number;
  issues: Issue[];
  overlappingSessions: number;
}
