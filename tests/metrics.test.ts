import { describe, expect, it } from "vitest";
import { cleanExport } from "@/lib/clean";
import { dayShape, heatmap, peak, stationDemand } from "@/lib/demand";
import { areaCapacity, change, comparedPeriods, daily, lastWeek, thisWeek, totals } from "@/lib/metrics";
import { faultsIn, utilization } from "@/lib/usage";
import { parseDay, resolveSlot } from "@/lib/filters";
import { DAY, parseLocal } from "@/lib/time";
import { ds, inArea, raw } from "./fixture";

const at = (day: string) => parseLocal(day);
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

describe("week on week", () => {
  it("uses the last 7 days and the 7 before", () => {
    expect(thisWeek(ds)).toEqual({ start: at("2026-12-13"), end: at("2026-12-20") });
    expect(lastWeek(ds)).toEqual({ start: at("2026-12-06"), end: at("2026-12-13") });
  });
  it("matches a sum taken straight from the raw export", () => {
    const seen = new Set<string>();
    let revenue = 0;
    for (const s of raw.sessions) {
      if (s.start < "2026-12-13" || seen.has(s.session_id)) continue;
      seen.add(s.session_id);
      const price = raw.stations.find((r) => r.station_id === s.station_id)?.price_per_kwh_bdt ?? 0;
      revenue += s.revenue_bdt ?? Math.abs(s.energy_kwh) * price;
    }
    const now = totals(ds, ds.stations, thisWeek(ds));
    const before = totals(ds, ds.stations, lastWeek(ds));
    expect(now.revenue).toBeCloseTo(revenue, 4);
    expect([now.sessions, before.sessions]).toEqual([4153, 3989]);
    expect(change(now.revenue, before.revenue)).toBeCloseTo(0.034, 3);
    expect(now.utilization).toBeCloseTo(0.163, 3);
    expect(before.utilization).toBeCloseTo(0.158, 3);
  });
  it("has no change to report from zero", () => expect(change(5, 0)).toBeNull());
});

describe("daily", () => {
  it("adds up to the total and keeps empty days", () => {
    const points = daily(ds, ds.stations, ds.window);
    expect(points).toHaveLength(30);
    expect(points.reduce((sum, p) => sum + p.revenue, 0)).toBeCloseTo(totals(ds, ds.stations, ds.window).revenue, 2);
    const offline = daily(ds, ds.stations.filter((s) => s.id === "ST-018"), thisWeek(ds));
    expect(offline.map((p) => p.sessions > 0)).toEqual([true, true, true, true, false, false, false]);
  });
});

describe("utilization and heatmap", () => {
  it("splits a session across blocks and counts an overlap once", () => {
    const [charger] = raw.chargers;
    const row = { ...raw.sessions[0], charger_id: charger.charger_id, station_id: charger.station_id };
    const small = cleanExport({
      ...raw, chargers: [charger], stations: [raw.stations[0]], faults: [], tickets: [],
      sessions: [
        { ...row, session_id: "a", start: "2026-12-15T17:30:00", end: "2026-12-15T18:30:00" },
        { ...row, session_id: "b", start: "2026-12-15T18:00:00", end: "2026-12-15T19:00:00" },
      ],
    });
    const day = { start: at("2026-12-15"), end: at("2026-12-16") };
    const used = heatmap(small.stations, day).filter((c) => c.utilization > 0);
    expect(used).toEqual([
      { weekday: 2, block: 8, days: 1, utilization: 0.25 },
      { weekday: 2, block: 9, days: 1, utilization: 0.5 },
    ]);
    expect(utilization(small.stations[0].chargers, day)).toBeCloseTo(1.5 / 24, 10);
  });
  it("reconciles: cells weighted by days give the overall utilization", () => {
    for (const stations of [ds.stations, inArea("Uttara")]) {
      const cells = heatmap(stations, ds.window);
      expect(cells).toHaveLength(84);
      const weighted = cells.reduce((sum, c) => sum + c.utilization * c.days, 0) / (30 * 12);
      expect(weighted).toBeCloseTo(totals(ds, stations, ds.window).utilization, 10);
    }
  });
  it("marks weekdays the range does not hold", () => {
    const cells = heatmap(ds.stations, { start: ds.now - DAY, end: ds.now });
    expect(cells.filter((c) => c.days > 0).map((c) => c.weekday)).toEqual(new Array(12).fill(6));
  });
  it("finds the evening peak on every day of the week", () => {
    const cells = heatmap(ds.stations, ds.window);
    for (const weekday of [null, 0, 1, 2, 3, 4, 5, 6]) expect(peak(dayShape(cells, weekday))).toBe(9);
    expect(peak(dayShape(heatmap([], ds.window), null))).toBeNull();
  });

  it("averages the hours of a day to the utilization of the whole range", () => {
    const hours = dayShape(heatmap(ds.stations, ds.window), null);
    expect(mean(hours.map((h) => h.utilization))).toBeCloseTo(totals(ds, ds.stations, ds.window).utilization, 10);
  });
});

describe("comparedPeriods", () => {
  it("is this week and last week until dates are chosen", () => {
    expect(comparedPeriods(ds, ds.window)).toEqual({ current: thisWeek(ds), previous: lastWeek(ds) });
  });

  it("follows chosen dates, and has nothing to compare when the data does not reach back", () => {
    const five = { start: at("2026-12-01"), end: at("2026-12-06") };
    expect(comparedPeriods(ds, five)).toEqual({ current: five, previous: { start: at("2026-11-26"), end: five.start } });
    expect(comparedPeriods(ds, { start: at("2026-11-20"), end: at("2026-11-25") }).previous).toBeNull();
  });
});

describe("stationDemand", () => {
  it("without a slot equals each station's own totals", () => {
    const demand = stationDemand(ds, ds.stations, ds.window, null);
    for (const station of ds.stations.slice(0, 5)) {
      const own = totals(ds, [station], ds.window);
      expect(demand.get(station.id)?.sessions).toBe(own.sessions);
      expect(demand.get(station.id)?.utilization).toBeCloseTo(own.utilization, 10);
    }
  });
  it("slots add up to the whole", () => {
    const station = inArea("Gulshan")[0];
    const blocks = Array.from({ length: 12 }, (_, block) =>
      stationDemand(ds, [station], ds.window, { weekday: null, block }).get(station.id));
    const own = totals(ds, [station], ds.window);
    expect(blocks.reduce((sum, d) => sum + (d?.sessions ?? 0), 0)).toBe(own.sessions);
    expect(mean(blocks.map((d) => d?.utilization ?? 0))).toBeCloseTo(own.utilization, 10);
  });
});

describe("areaCapacity", () => {
  const areas = areaCapacity(ds.stations, ds.window);
  it("lists the least used area first and counts every station", () => {
    expect(areas).toHaveLength(8);
    expect(areas[0].area).toBe("Mirpur");
    expect(areas.map((a) => a.utilization)).toEqual(areas.map((a) => a.utilization).sort((a, b) => a - b));
    expect(areas.flatMap((a) => a.stations)).toHaveLength(40);
    expect(areas.reduce((sum, a) => sum + a.chargers, 0)).toBe(172);
    expect(areas.find((a) => a.area === "Dhanmondi")?.utilization).toBeCloseTo(0.158, 3);
  });
  it("counts idle hours as available minus used", () => {
    for (const a of areas) expect(a.idleChargerHours).toBeCloseTo(a.chargers * 720 * (1 - a.utilization), 6);
  });
});

describe("faultsIn", () => {
  it("includes a fault reported earlier that was still open in the range", () => {
    const found = faultsIn(ds, ["ST-030"], thisWeek(ds)).map((f) => f.id);
    expect(found).toContain("F0099");
  });
});

describe("values from the address bar", () => {
  it("drops a slot that does not exist or is not in the range", () => {
    const monday = { start: parseLocal("2026-12-14"), end: parseLocal("2026-12-15") };
    expect(resolveSlot(1, 9, monday)).toEqual({ weekday: 1, block: 9 });
    expect(resolveSlot(null, 9, monday)).toEqual({ weekday: null, block: 9 });
    expect(resolveSlot(2, 9, monday)).toBeNull();
    expect(resolveSlot(null, 99, monday)).toBeNull();
  });
  it("rejects a day that is not in the calendar", () => {
    expect(parseDay("2026-11-31")).toBeNaN();
    expect(parseDay("2026-11-30")).toBe(parseLocal("2026-11-30"));
  });
});
