import {
  BASELINE_MS, SEVERITY_RANK, SILENT_GAP_FACTOR, SILENT_MIN_HISTORY_MS, SILENT_MIN_HOURS,
} from "./definitions";
import { describe } from "./reason";
import { DAY, HOUR } from "./time";
import type { Charger, Dataset, Fault, Station } from "./types";

/** critical: send someone today. warning: plan it this week. healthy: nothing serious open. */
export type Status = "critical" | "warning" | "healthy";

/**
 * down: silent. critical: a critical fault nobody has been given.
 * warning: a critical fault already assigned, or a high-severity one. ok: working, perhaps with a lesser fault.
 */
export type ChargerState = "down" | "critical" | "warning" | "ok";

export interface ChargerHealth {
  charger: Charger;
  state: ChargerState;
  openFaults: Fault[];
  /** Start of the latest session. */
  lastSessionAt: number | null;
}

export interface StationHealth {
  station: Station;
  status: Status;
  /** Every charger is down. */
  offline: boolean;
  chargers: ChargerHealth[];
  /** Worst first, then oldest first. */
  openFaults: Fault[];
  /** The fault that sets the status, if one does. */
  leadFault: Fault | null;
  /** When the problem began: last session for silence, else when the lead fault was reported. */
  since: number | null;
  /** From `since` to now, in ms. */
  age: number | null;
  assigned: boolean;
  /** Usual daily revenue of the affected chargers. */
  revenuePerDay: number;
  reason: string;
  shortReason: string;
}

export const isOpenAt = (fault: Fault, at: number): boolean =>
  fault.reportedAt < at && (fault.resolvedAt === null || fault.resolvedAt >= at);

/** A ticket counts whatever its status: "closed" on a fault that is still open means somebody has it. */
const isAssigned = (fault: Fault): boolean => fault.ticket !== null;

/**
 * Quiet for over a day AND for much longer than this charger has ever been quiet before.
 * An open fault is not used as proof: most chargers that have one keep on selling.
 */
export function isSilent(charger: Charger, at: number, dataStart: number): boolean {
  if (at - dataStart < SILENT_MIN_HISTORY_MS) return false;
  const starts = charger.starts.filter((t) => t < at);
  const last = starts.at(-1);
  if (last === undefined) return true;
  let longestGap = starts[0] - dataStart;
  for (let i = 1; i < starts.length; i++) longestGap = Math.max(longestGap, starts[i] - starts[i - 1]);
  return at - last > Math.max(SILENT_MIN_HOURS * HOUR, SILENT_GAP_FACTOR * longestGap);
}

function chargerHealth(ds: Dataset, charger: Charger, stationFaults: Fault[]): ChargerHealth {
  const openFaults = stationFaults.filter((f) => f.chargerId === charger.id);
  const criticals = openFaults.filter((f) => f.severity === "critical");
  let state: ChargerState = "ok";
  if (isSilent(charger, ds.now, ds.window.start)) state = "down";
  else if (criticals.some((f) => !isAssigned(f))) state = "critical";
  else if (criticals.length > 0 || openFaults.some((f) => f.severity === "high")) state = "warning";
  return { charger, state, openFaults, lastSessionAt: charger.starts.findLast((t) => t < ds.now) ?? null };
}

const healthCache = new WeakMap<Dataset, Map<string, StationHealth>>();

/** Health never changes for a loaded dataset, and many components ask for it, so each station is worked out once. */
export function stationHealth(ds: Dataset, station: Station): StationHealth {
  const known = healthCache.get(ds) ?? new Map<string, StationHealth>();
  healthCache.set(ds, known);
  const health = known.get(station.id) ?? workOutHealth(ds, station);
  known.set(station.id, health);
  return health;
}

/** When a station that sells nothing now made its last sale, if that was before `at`. Otherwise null. */
export function stoppedBefore(ds: Dataset, station: Station, at: number): number | null {
  const { offline, since } = stationHealth(ds, station);
  return offline && since !== null && since < at ? since : null;
}

function workOutHealth(ds: Dataset, station: Station): StationHealth {
  const openFaults = ds.faults
    .filter((f) => f.stationId === station.id && isOpenAt(f, ds.now))
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || a.reportedAt - b.reportedAt);
  const chargers = station.chargers.map((c) => chargerHealth(ds, c, openFaults));
  const down = chargers.filter((c) => c.state === "down");
  const offline = chargers.length > 0 && down.length === chargers.length;

  // Within the worst severity, a fault nobody has comes before one that is being handled.
  const worst = openFaults.filter((f) => f.severity === openFaults[0].severity);
  const serious = worst.length > 0 && SEVERITY_RANK[worst[0].severity] <= SEVERITY_RANK.high;
  const leadFault = serious ? (worst.find((f) => !isAssigned(f)) ?? worst[0]) : null;
  const leadFaults = leadFault ? worst.filter((f) => isAssigned(f) === isAssigned(leadFault)) : [];
  const assigned = leadFault !== null && isAssigned(leadFault);

  const urgent = offline || (leadFault?.severity === "critical" && !assigned);
  const status: Status = urgent ? "critical" : leadFault || down.length > 0 ? "warning" : "healthy";

  const lastSessions = down.flatMap((c) => c.lastSessionAt ?? []);
  const silentSince = lastSessions.length > 0 ? Math.max(...lastSessions) : null;
  const since = offline || !leadFault ? silentSince : leadFault.reportedAt;
  const affected = offline || !leadFault ? down.map((c) => c.charger.id) : leadFaults.map((f) => f.chargerId);

  return {
    station, status, offline, chargers, openFaults, leadFault, assigned,
    since,
    age: since === null ? null : ds.now - since,
    // For a silent charger the average stops at its last session, or the outage would hide its own cost.
    revenuePerDay: usualRevenuePerDay(ds, new Set(affected), offline || !leadFault ? (silentSince ?? ds.now) : ds.now),
    ...describe({
      station, offline, silentSince, leadFault, leadFaults,
      silent: down.map((c) => c.charger.label),
      openFaultCount: openFaults.length,
      otherCriticals: openFaults.filter((f) => f.severity === "critical" && !leadFaults.includes(f)).length,
    }),
  };
}

function usualRevenuePerDay(ds: Dataset, chargerIds: Set<string>, until: number): number {
  const from = Math.max(ds.window.start, until - BASELINE_MS);
  if (chargerIds.size === 0 || until <= from) return 0;
  let revenue = 0;
  for (const s of ds.sessions) {
    if (s.start >= from && s.start <= until && chargerIds.has(s.chargerId)) revenue += s.revenue;
  }
  return revenue / ((until - from) / DAY);
}

/** Lower is more urgent. */
function urgency(health: StationHealth): number {
  if (health.offline) return 0;
  if (health.status === "critical") return 1;
  if (health.leadFault?.severity === "critical") return 2;
  return health.status === "warning" ? 3 : 4;
}

/** Most urgent first; within the same urgency, the station with more revenue exposed. */
export function rankStations(ds: Dataset, stations: Station[]): StationHealth[] {
  return stations
    .map((s) => stationHealth(ds, s))
    .sort((a, b) => urgency(a) - urgency(b) || b.revenuePerDay - a.revenuePerDay);
}
