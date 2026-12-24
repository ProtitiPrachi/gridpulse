import { describe, expect, it } from "vitest";
import { heatmap } from "@/lib/demand";
import { areaCapacity, thisWeek } from "@/lib/metrics";
import {
  axisBounds, capacityRows, demandLevel, emptyMessage, scaleTop, spreadLabels, weekTitle, whenTitle, whereTitle,
} from "@/lib/overview";
import { DAY, parseLocal } from "@/lib/time";
import { ds, inArea } from "./fixture";

describe("week", () => {
  it("states the change in words", () => {
    expect(weekTitle(0.0341)).toEqual({ text: "Revenue up 3.4% on last week", direction: "up" });
    expect(weekTitle(-0.021)).toEqual({ text: "Revenue down 2.1% on last week", direction: "down" });
    expect(weekTitle(0.004).text).toBe("Revenue level with last week");
    expect(weekTitle(null).text).toBe("No revenue last week");
  });

  it("rounds the axis outwards", () => {
    expect(axisBounds([634_795, 728_834])).toEqual([600_000, 750_000]);
    expect(axisBounds([61_000, 98_000])).toEqual([60_000, 100_000]);
  });

  it("keeps the line names apart without swapping them", () => {
    expect(spreadLabels(50, 54, 16)).toEqual([44, 60]);
    expect(spreadLabels(54, 50, 16)).toEqual([60, 44]);
    expect(spreadLabels(10, 60, 16)).toEqual([10, 60]);
  });
});

describe("when", () => {
  it("names the day only when one day leads", () => {
    expect(whenTitle({ weekday: null, block: 9 })).toBe("Busiest from 18:00 to 20:00");
    expect(whenTitle({ weekday: 5, block: 9 })).toBe("Busiest on Friday, 18:00 to 20:00");
  });

  it("puts every cell in one of six steps", () => {
    const cells = heatmap(ds.stations, ds.window);
    const top = scaleTop(cells);
    expect(top).toBeCloseTo(0.3);
    const levels = cells.map((c) => demandLevel(c.utilization, top));
    expect(Math.min(...levels)).toBe(0);
    expect(Math.max(...levels)).toBe(5);
    expect(scaleTop([])).toBe(0.05);
  });
});

describe("where", () => {
  it("lists areas, or the stations of one area", () => {
    const range = thisWeek(ds);
    expect(capacityRows(areaCapacity(ds.stations, range), range, null)).toHaveLength(8);
    const areas = areaCapacity(inArea("Mohakhali"), range);
    const rows = capacityRows(areas, range, "Mohakhali");
    expect(rows).toHaveLength(5);
    expect(rows.reduce((sum, r) => sum + r.idleHoursPerDay, 0)).toBeCloseTo(areas[0].idleChargerHours / 7);
  });

  it("names the least and the most used area", () => {
    const rows = capacityRows(areaCapacity(ds.stations, ds.window), ds.window, null);
    expect(whereTitle(rows)).toBe("Mirpur most unused, Bashundhara least");
    expect(whereTitle(rows.slice(0, 1))).toBe("Mirpur, share unused");
  });

  it("names the filter behind an empty chart", () => {
    const start = parseLocal("2026-12-06");
    expect(emptyMessage(null, { start, end: start + 3 * DAY })).toBe("No sessions from 6 Dec to 8 Dec.");
    expect(emptyMessage("Uttara", { start, end: start + DAY })).toBe("No sessions in Uttara on 6 Dec.");
  });
});
