import { describe, expect, it } from "vitest";
import { describe as describeSituation, type Situation } from "@/lib/reason";
import { isSilent, rankStations, stationHealth, type Status, stoppedBefore } from "@/lib/status";
import { DAY, HOUR } from "@/lib/time";
import type { Charger, Fault } from "@/lib/types";
import { ds } from "./fixture";

const ranked = rankStations(ds, ds.stations);
const ids = (status: Status) => ranked.filter((h) => h.status === status).map((h) => h.station.id);

describe("station status now", () => {
  it("ranks the stations that need someone today", () => {
    expect(ids("critical")).toEqual(["ST-018", "ST-033", "ST-022", "ST-034", "ST-030"]);
  });
  it("puts assigned critical faults ahead of high-severity ones, and calls the rest healthy", () => {
    expect(ids("warning").slice(0, 6).sort()).toEqual(["ST-009", "ST-017", "ST-025", "ST-032", "ST-035", "ST-040"]);
    expect(ids("warning").slice(6).sort()).toEqual(["ST-004", "ST-012", "ST-016", "ST-020", "ST-021", "ST-023", "ST-028"]);
    expect(ids("healthy")).toHaveLength(22);
  });
  it("sees the offline station and its usual revenue", () => {
    const [first] = ranked;
    expect(first).toMatchObject({ offline: true, assigned: false, leadFault: { id: "F0127" } });
    expect(first.chargers.every((c) => c.state === "down")).toBe(true);
    expect(first.revenuePerDay / 1000).toBeCloseTo(14.1, 1);
    expect(ranked.filter((h) => h.offline)).toHaveLength(1);
  });
  it("counts a closed ticket on an open fault as assigned", () => {
    for (const id of ["ST-017", "ST-040"]) expect(ranked.find((h) => h.station.id === id)?.assigned).toBe(true);
  });
});

describe("silence rule", () => {
  it("never flags a station that later resumed, on any earlier day", () => {
    let daysChecked = 0;
    for (let now = ds.window.start + 7 * DAY; now < ds.now; now += DAY) {
      const flagged = ds.stations.filter((s) => stationHealth({ ...ds, now }, s).offline);
      const resumed = flagged.filter((s) => s.chargers.some((c) => c.starts.some((t) => t >= now)));
      expect(resumed.map((s) => s.id)).toEqual([]);
      daysChecked += 1;
    }
    expect(daysChecked).toBe(23);
  });
  it("needs both a day of quiet and 1.5 times the longest earlier gap", () => {
    const charger = (gap: number): Charger => ({
      id: "X-C1", label: "C1", stationId: "X", type: "AC 22kW", powerKw: 22, busy: [],
      starts: Array.from({ length: 40 }, (_, i) => i * gap),
    });
    const last = (gap: number) => 39 * gap;
    expect(isSilent(charger(6 * HOUR), last(6 * HOUR) + 23 * HOUR, 0)).toBe(false);
    expect(isSilent(charger(6 * HOUR), last(6 * HOUR) + 25 * HOUR, 0)).toBe(true);
    expect(isSilent(charger(20 * HOUR), last(20 * HOUR) + 29 * HOUR, 0)).toBe(false);
    expect(isSilent(charger(20 * HOUR), last(20 * HOUR) + 31 * HOUR, 0)).toBe(true);
  });
});

describe("wording", () => {
  const [offline] = ranked;
  const fault = (charger: string, technician: string | null, severity: Fault["severity"] = "critical"): Fault => ({
    id: charger, chargerId: `ST-018-${charger}`, stationId: "ST-018", code: "CONNECTOR_FAULT", severity,
    reportedAt: ds.now - 3 * DAY, resolvedAt: null,
    ticket: technician ? { id: "T", technician, status: "open", createdAt: ds.now } : null,
  });
  const say = (change: Partial<Situation>) => describeSituation({
    station: offline.station, offline: false, silent: [], silentSince: null, leadFault: null, leadFaults: [], openFaultCount: 0, otherCriticals: 0, ...change,
  });
  const faults = (...list: Fault[]) => say({ leadFault: list[0], leadFaults: list, openFaultCount: list.length });

  it("explains an offline station", () => {
    expect(offline.reason).toBe("All 3 chargers stopped selling. Last session began 16 Dec, 23:19. Network loss, nobody assigned.");
    expect(offline.shortReason).toBe("All 3 chargers stopped selling");
    const single = { ...offline.station, chargers: offline.station.chargers.slice(0, 1) };
    expect(say({ station: single, offline: true, silentSince: ds.now }).reason).toBe("The only charger stopped selling. Last session began 20 Dec, 00:00. No fault reported.");
  });
  it("explains one fault, with and without a technician", () => {
    expect(faults(fault("C3", null))).toEqual({
      reason: "Critical connector fault on C3 since 17 Dec, nobody assigned.", shortReason: "Connector fault, unassigned",
    });
    expect(faults(fault("C3", "Rakib", "high")).reason).toBe("High-severity connector fault on C3 since 17 Dec, Rakib assigned.");
  });
  it("mentions a critical fault somebody already has", () => {
    expect(ranked.find((h) => h.station.id === "ST-022")?.reason)
      .toBe("Critical payment terminal fault on C1 since 5 Dec, nobody assigned. 1 more critical fault already assigned.");
  });
  it("mentions a silent charger beside a fault", () => {
    const one = fault("C3", "Rakib");
    expect(say({ leadFault: one, leadFaults: [one], openFaultCount: 1, silent: ["C1"] }).reason)
      .toBe("Critical connector fault on C3 since 17 Dec, Rakib assigned. C1 stopped selling.");
  });
  it("knows whether a station had stopped by a date", () => {
    expect(stoppedBefore(ds, offline.station, ds.now)).toBe(offline.since);
    expect(stoppedBefore(ds, offline.station, ds.now - 10 * DAY)).toBeNull();
    expect(stoppedBefore(ds, ranked[1].station, ds.now)).toBeNull();
  });
  it("explains several faults", () => {
    expect(faults(fault("C2", null), fault("C1", null))).toEqual({
      reason: "2 critical faults on C1 and C2, the oldest since 17 Dec, nobody assigned.", shortReason: "2 critical faults, unassigned",
    });
    expect(faults(fault("C1", "Rakib"), fault("C2", "Arif")).reason).toContain("Arif and Rakib assigned.");
  });
  it("never says a station stopped selling because of a fault", () => {
    expect(ranked.filter((h) => !h.offline).every((h) => !/stopped selling/i.test(h.reason))).toBe(true);
    expect(say({ silent: ["C2"], silentSince: ds.now }).shortReason).toBe("1 of 3 chargers stopped selling");
  });
  it("keeps short reasons to six words", () => {
    expect(ranked.every((h) => h.shortReason.split(" ").length <= 6)).toBe(true);
  });
});
