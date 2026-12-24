import { nowOf } from "./definitions";
import { formatDateTime, formatNumber } from "./format";
import type { RawExport, RawFault, RawSession } from "./schema";
import { DAY, parseLocal } from "./time";
import type { Charger, Dataset, Fault, Interval, Issue, IssueKind, Session, Ticket } from "./types";

/**
 * Turns the raw export into the model the app reads. A record is repaired when another
 * field proves the right value, and dropped only when it is a copy. Every change is
 * written to `issues`.
 */
export function cleanExport(raw: RawExport): Dataset {
  const [from, to] = raw.meta.period.split(" to ");
  const window: Interval = { start: parseLocal(from), end: parseLocal(to) + DAY };
  const now = nowOf(window);
  const issues: Issue[] = [];

  const price = new Map(raw.stations.map((s) => [s.station_id, s.price_per_kwh_bdt]));
  const sessions = withoutDuplicates(raw.sessions, issues)
    .map((s) => cleanSession(s, price.get(s.station_id) ?? 0, issues))
    .sort((a, b) => a.start - b.start);

  const { chargers, overlappingSessions } = buildChargers(raw, sessions);
  const chargersByStation = Map.groupBy(chargers, (c) => c.stationId);
  const stations = raw.stations.map((s) => ({
    id: s.station_id,
    name: s.name,
    area: s.area,
    lat: s.lat,
    lng: s.lng,
    openedOn: s.opened_on,
    pricePerKwh: s.price_per_kwh_bdt,
    chargers: chargersByStation.get(s.station_id) ?? [],
  }));

  const ticketByFault = new Map<string, Ticket>(raw.tickets.map((t) => [
    t.fault_id,
    { id: t.ticket_id, technician: t.technician, status: t.status, createdAt: parseLocal(t.created_at) },
  ]));
  const faults = raw.faults
    .map((f) => cleanFault(f, ticketByFault.get(f.fault_id) ?? null, now, issues))
    .sort((a, b) => b.reportedAt - a.reportedAt);

  return {
    areas: [...new Set(stations.map((s) => s.area))].sort(),
    stations,
    stationById: new Map(stations.map((s) => [s.id, s])),
    sessions,
    faults,
    window,
    now,
    issues,
    overlappingSessions,
  };
}

function withoutDuplicates(rows: RawSession[], issues: Issue[]): RawSession[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    if (!seen.has(row.session_id)) {
      seen.add(row.session_id);
      return true;
    }
    issues.push({
      kind: "duplicate", recordId: row.session_id, stationId: row.station_id, action: "excluded",
      reason: "The same session appears twice. The copy is left out so it is not counted twice.",
    });
    return false;
  });
}

function cleanSession(raw: RawSession, price: number, issues: Issue[]): Session {
  const found: IssueKind[] = [];
  const note = (kind: IssueKind, action: Issue["action"], reason: string) => {
    found.push(kind);
    issues.push({ kind, recordId: raw.session_id, stationId: raw.station_id, action, reason });
  };
  const start = parseLocal(raw.start);
  const end = parseLocal(raw.end);

  const kwh = Math.abs(raw.energy_kwh);
  if (raw.energy_kwh < 0) {
    note("negative-energy", "corrected",
      `Energy was ${raw.energy_kwh} kWh. The bill matches ${kwh} kWh at the station's price, so only the sign was wrong.`);
  }
  if (end <= start) {
    note("zero-duration", "flagged",
      "It starts and ends in the same minute but was billed normally. The sale counts; it adds no charging time.");
  }
  const revenue = raw.revenue_bdt ?? kwh * price;
  if (raw.revenue_bdt === null) {
    note("missing-revenue", "corrected",
      `The amount was blank. It is worked out as ${kwh} kWh at ৳${price}, which is ৳${formatNumber(revenue)}.`);
  }
  return {
    id: raw.session_id,
    chargerId: raw.charger_id,
    stationId: raw.station_id,
    start,
    end: Math.max(start, end),
    kwh,
    revenue,
    payment: raw.payment,
    issues: found,
  };
}

function cleanFault(raw: RawFault, ticket: Ticket | null, now: number, issues: Issue[]): Fault {
  let resolvedAt = raw.resolved_at === null ? null : parseLocal(raw.resolved_at);
  if (resolvedAt !== null && resolvedAt > now) {
    issues.push({
      kind: "future-fix", recordId: raw.fault_id, stationId: raw.station_id, action: "corrected",
      reason: `The fix is dated ${formatDateTime(resolvedAt)}, after the data ends. The fault is treated as still open.`,
    });
    resolvedAt = null;
  }
  return {
    id: raw.fault_id,
    chargerId: raw.charger_id,
    stationId: raw.station_id,
    code: raw.code,
    severity: raw.severity,
    reportedAt: parseLocal(raw.reported_at),
    resolvedAt,
    ticket,
  };
}

function buildChargers(raw: RawExport, sessions: Session[]) {
  const byCharger = Map.groupBy(sessions, (s) => s.chargerId);
  let overlappingSessions = 0;
  const chargers = raw.chargers.map((c): Charger => {
    const own = byCharger.get(c.charger_id) ?? [];
    const { merged, overlaps } = mergeIntervals(own);
    overlappingSessions += overlaps;
    return {
      id: c.charger_id,
      label: c.charger_id.split("-").at(-1) ?? c.charger_id,
      stationId: c.station_id,
      type: c.type,
      powerKw: Number(/(\d+)kW$/.exec(c.type)?.[1] ?? 0),
      starts: own.map((s) => s.start),
      busy: merged,
    };
  });
  return { chargers, overlappingSessions };
}

/** Merges intervals sorted by start, and counts how many began while another was still running. */
export function mergeIntervals(sorted: Interval[]): { merged: Interval[]; overlaps: number } {
  const merged: Interval[] = [];
  let overlaps = 0;
  for (const { start, end } of sorted) {
    if (end <= start) continue;
    const last = merged.at(-1);
    if (last && start < last.end) {
      overlaps += 1;
      last.end = Math.max(last.end, end);
    } else merged.push({ start, end });
  }
  return { merged, overlaps };
}
