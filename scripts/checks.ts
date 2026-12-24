import type { RawExport, RawSession } from "../lib/schema";
import { isSilent } from "../lib/status";
import { SILENT_MIN_HISTORY_MS, SILENT_MIN_HOURS } from "../lib/definitions";
import { DAY, HOUR, parseLocal } from "../lib/time";
import type { Dataset, Interval } from "../lib/types";

export interface Check {
  label: string;
  /** Ids of the records that fail, in file order. */
  found: string[];
}

/** Generous box around Dhaka city. */
const DHAKA = { south: 23.65, north: 23.95, west: 90.3, east: 90.55 };
const EXTREME_HOURS = 12;

const repeats = (ids: string[]): string[] => {
  const seen = new Set<string>();
  return ids.filter((id) => seen.size === seen.add(id).size);
};
const hours = (s: RawSession): number => (parseLocal(s.end) - parseLocal(s.start)) / HOUR;

/** Every check from the brief, including the ones that find nothing. */
export function runChecks(raw: RawExport, ds: Dataset): Check[] {
  const { stations, chargers, sessions, faults, tickets } = raw;
  const { start, end } = ds.window;
  const stationIds = new Set(stations.map((s) => s.station_id));
  const stationOfCharger = new Map(chargers.map((c) => [c.charger_id, c.station_id]));
  const price = new Map(stations.map((s) => [s.station_id, s.price_per_kwh_bdt]));
  const power = new Map(ds.stations.flatMap((s) => s.chargers).map((c) => [c.id, c.powerKw]));
  const faultById = new Map(faults.map((f) => [f.fault_id, f]));
  const ticketed = new Map(tickets.map((t) => [t.fault_id, t]));
  const isOpen = (f: RawExport["faults"][number]) => f.resolved_at === null || parseLocal(f.resolved_at) > end;
  const openFaults = faults.filter(isOpen);
  const all = ds.stations.flatMap((s) => s.chargers);

  const sessionIds = (test: (s: RawSession) => boolean) => sessions.filter(test).map((s) => s.session_id);
  const faultIds = (test: (f: RawExport["faults"][number]) => boolean) => faults.filter(test).map((f) => f.fault_id);
  const misplaced = (id: string, stationId: string) => stationOfCharger.get(id) !== stationId;
  const outside = (value: string) => parseLocal(value) < start || parseLocal(value) >= end;
  const timestamps = [
    ...sessions.flatMap((s) => [s.start, s.end]),
    ...faults.flatMap((f) => [f.reported_at, f.resolved_at ?? []].flat()),
    ...tickets.map((t) => t.created_at),
  ];
  const shape = (value: string) => value.replace(/\d/g, "0");
  const areaKey = (area: string) => area.toLowerCase().replace(/[^a-z]/g, "");

  const bySessionId = Map.groupBy(sessions, (s) => s.session_id);
  const copies = [...bySessionId.values()].filter((rows) => rows.length > 1);

  return [
    { label: "Duplicate session ids", found: repeats(sessions.map((s) => s.session_id)) },
    {
      label: "  of those, copies that differ from the original",
      found: copies.filter((rows) => new Set(rows.map((r) => JSON.stringify(r))).size > 1).map((rows) => rows[0].session_id),
    },
    { label: "Duplicate station ids", found: repeats(stations.map((s) => s.station_id)) },
    { label: "Duplicate charger ids", found: repeats(chargers.map((c) => c.charger_id)) },
    { label: "Duplicate fault ids", found: repeats(faults.map((f) => f.fault_id)) },
    { label: "Duplicate ticket ids, or two tickets for one fault", found: [...repeats(tickets.map((t) => t.ticket_id)), ...repeats(tickets.map((t) => t.fault_id))] },
    {
      label: "Different ids, same charger, start and end",
      found: [...Map.groupBy(ds.sessions, (s) => `${s.chargerId} ${s.start} ${s.end}`).values()]
        .filter((group) => group.length > 1)
        .map((group) => group.map((s) => s.id).join(" and ")),
    },
    { label: "Sessions overlapping an earlier one on the same charger", found: overlapping(ds) },
    { label: "Sessions ending before they start", found: sessionIds((s) => hours(s) < 0) },
    { label: "Sessions with zero duration", found: sessionIds((s) => hours(s) === 0) },
    { label: `Sessions longer than ${EXTREME_HOURS} hours`, found: sessionIds((s) => hours(s) > EXTREME_HOURS) },
    { label: "Sessions with negative energy", found: sessionIds((s) => s.energy_kwh < 0) },
    { label: "Sessions with zero energy", found: sessionIds((s) => s.energy_kwh === 0) },
    {
      label: "Energy above what the charger can deliver in the time",
      found: sessionIds((s) => hours(s) > 0 && Math.abs(s.energy_kwh) > (power.get(s.charger_id) ?? 0) * hours(s) + 0.01),
    },
    { label: "Sessions with no amount", found: sessionIds((s) => s.revenue_bdt === null) },
    { label: "Sessions with a zero or negative amount", found: sessionIds((s) => s.revenue_bdt !== null && s.revenue_bdt <= 0) },
    {
      label: "Amount differs from energy x station price",
      found: sessionIds((s) => s.revenue_bdt !== null
        && Math.abs(s.revenue_bdt - Math.abs(s.energy_kwh) * (price.get(s.station_id) ?? 0)) > 0.02),
    },
    { label: "Chargers with an unknown station", found: chargers.filter((c) => !stationIds.has(c.station_id)).map((c) => c.charger_id) },
    { label: "Stations with no chargers", found: ds.stations.filter((s) => s.chargers.length === 0).map((s) => s.id) },
    { label: "Sessions with an unknown or mismatched charger", found: sessionIds((s) => misplaced(s.charger_id, s.station_id)) },
    { label: "Faults with an unknown or mismatched charger", found: faultIds((f) => misplaced(f.charger_id, f.station_id)) },
    { label: "Tickets for an unknown fault", found: tickets.filter((t) => !faultById.has(t.fault_id)).map((t) => t.ticket_id) },
    { label: "Mixed date formats or time zones", found: timestamps.filter((t) => shape(t) !== shape(timestamps[0])) },
    { label: "Sessions starting outside the export period", found: sessionIds((s) => outside(s.start)) },
    { label: "Sessions running past the end of the period", found: sessionIds((s) => parseLocal(s.end) > end) },
    { label: "Faults reported outside the export period", found: faultIds((f) => outside(f.reported_at)) },
    { label: "Faults fixed after the export ends", found: faultIds((f) => f.resolved_at !== null && parseLocal(f.resolved_at) > end) },
    {
      label: "Area name variants",
      found: [...Map.groupBy(ds.areas, areaKey).values()].filter((names) => names.length > 1).map((names) => names.join(" / ")),
    },
    {
      label: "Coordinates missing, swapped or outside Dhaka",
      found: stations
        .filter((s) => !(s.lat > DHAKA.south && s.lat < DHAKA.north && s.lng > DHAKA.west && s.lng < DHAKA.east))
        .map((s) => s.station_id),
    },
    { label: "Faults fixed before they were reported", found: faultIds((f) => f.resolved_at !== null && f.resolved_at < f.reported_at) },
    { label: "Tickets created before the fault was reported", found: tickets.filter((t) => t.created_at < (faultById.get(t.fault_id)?.reported_at ?? "")).map((t) => t.ticket_id) },
    { label: "Open faults whose ticket is closed", found: openFaults.filter((f) => ticketed.get(f.fault_id)?.status === "closed").map((f) => f.fault_id) },
    {
      label: "Fixed faults whose ticket is still open",
      found: faultIds((f) => !isOpen(f) && ticketed.has(f.fault_id) && ticketed.get(f.fault_id)?.status !== "closed"),
    },
    { label: "Open faults with no ticket", found: openFaults.filter((f) => !ticketed.has(f.fault_id)).map((f) => f.fault_id) },
    { label: "Chargers with an open fault", found: [...new Set(openFaults.map((f) => f.charger_id))] },
    {
      label: "  of those, still selling after the fault was reported",
      found: all
        .filter((c) => openFaults.some((f) => f.charger_id === c.id && c.starts.some((t) => t > parseLocal(f.reported_at))))
        .map((c) => c.id),
    },
    { label: "Silent chargers (see lib/definitions.ts)", found: all.filter((c) => isSilent(c, ds.now, start)).map((c) => c.id) },
    { label: "Chargers with no sessions at all", found: all.filter((c) => c.starts.length === 0).map((c) => c.id) },
  ];
}

function overlapping(ds: Dataset): string[] {
  const busyUntil = new Map<string, number>();
  const found: string[] = [];
  for (const s of ds.sessions) {
    if (s.end <= s.start) continue;
    const until = busyUntil.get(s.chargerId) ?? 0;
    if (s.start < until) found.push(s.id);
    busyUntil.set(s.chargerId, Math.max(until, s.end));
  }
  return found;
}

/** Tests the silence rule on every earlier day: an alarm is false when the charger later sold again. */
export function replaySilence(ds: Dataset) {
  const dayOnly = new Set<string>();
  let checks = 0;
  let falseAlarms = 0;
  for (let now = ds.window.start + SILENT_MIN_HISTORY_MS; now < ds.now; now += DAY) {
    for (const charger of ds.stations.flatMap((s) => s.chargers)) {
      checks += 1;
      if (!charger.starts.some((t) => t >= now)) continue;
      const last = charger.starts.findLast((t) => t < now);
      if (last !== undefined && now - last > SILENT_MIN_HOURS * HOUR) dayOnly.add(charger.id);
      if (isSilent(charger, now, ds.window.start)) falseAlarms += 1;
    }
  }
  return { checks, falseAlarms, dayOnlyChargers: dayOnly.size };
}

/** What utilization would be if overlapping sessions were simply added up. */
export function unmergedUtilization(ds: Dataset, range: Interval): number {
  const chargers = ds.stations.flatMap((s) => s.chargers).length;
  const busy = ds.sessions.reduce(
    (sum, s) => sum + Math.max(0, Math.min(s.end, range.end) - Math.max(s.start, range.start)), 0);
  return busy / (chargers * (range.end - range.start));
}
