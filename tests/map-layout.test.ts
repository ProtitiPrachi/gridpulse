import { describe, expect, it } from "vitest";
import { cameraOn, fitCamera, placeLabels, project, spreadRings, type Ring } from "@/lib/map-layout";
import { rankStations } from "@/lib/status";
import { ds } from "./fixture";

const size = { width: 928, height: 464 };
const camera = fitCamera(ds.stations, size, 44, 14);
const LOOK = { critical: { r: 18, weight: 4 }, warning: { r: 11, weight: 2 }, healthy: { r: 8, weight: 1 } };
const ranked = rankStations(ds, ds.stations);
const rings: Ring[] = ranked.map(({ station, status }) => ({
  id: station.id, area: station.area, ...project(station, camera, size), ...LOOK[status],
}));
const placed = spreadRings(rings);
const ring = (id: string, x: number, y: number, weight = 1): Ring => ({ id, area: "A", x, y, r: 8, weight });

describe("camera", () => {
  it("fits all 40 stations inside the padding", () => {
    for (const { x, y } of rings) {
      expect(x).toBeGreaterThan(43.9);
      expect(x).toBeLessThan(size.width - 43.9);
      expect(y).toBeGreaterThan(43.9);
      expect(y).toBeLessThan(size.height - 43.9);
    }
  });

  it("puts a station in the middle, or a set distance above it", () => {
    const station = ds.stations[0];
    expect(project(station, cameraOn(station, 13), size).y).toBeCloseTo(232);
    expect(project(station, cameraOn(station, 13, 60), size).y).toBeCloseTo(172);
  });
});

describe("spreadRings", () => {
  it("leaves no overlap on the real network and moves nobody far", () => {
    for (const a of placed) {
      for (const b of placed) {
        if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(Math.max(24, a.r + b.r + 6) - 1);
      }
      expect(Math.hypot(a.x - a.homeX, a.y - a.homeY)).toBeLessThan(45);
    }
  });

  it("leaves rings alone when they have room", () => {
    const [a, b] = spreadRings([ring("a", 0, 0), ring("b", 100, 0)]);
    expect([a.x, b.x]).toEqual([0, 100]);
  });

  it("moves the light ring more than the heavy one", () => {
    const [heavy, light] = spreadRings([ring("a", 0, 0, 4), ring("b", 10, 0, 1)]);
    expect(Math.abs(light.x - light.homeX)).toBeGreaterThan(3 * Math.abs(heavy.x - heavy.homeX));
  });

  it("separates two stations at the same point", () => {
    const [a, b] = spreadRings([ring("a", 5, 5), ring("b", 5, 5)]);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(24);
  });
});

describe("placeLabels", () => {
  const top = { id: ranked[0].station.id, name: ranked[0].station.name };

  it("names every area and the top station, with no two labels in one column closer than a row", () => {
    const labels = placeLabels(placed, top);
    expect(labels.filter((l) => !l.station)).toHaveLength(ds.areas.length);
    expect(labels.filter((l) => l.station).map((l) => l.text)).toEqual([top.name]);
    for (const side of ["left", "right"]) {
      const rows = labels.filter((l) => l.side === side && !l.station).map((l) => l.y).sort((a, b) => a - b);
      rows.slice(1).forEach((y, i) => expect(y - rows[i]).toBeGreaterThanOrEqual(18));
    }
  });

  it("does not repeat the area name when the filter already says it", () => {
    expect(placeLabels(placed.filter((r) => r.area === "Dhanmondi"), null)).toEqual([]);
  });
});
