import { describe, expect, it } from "vitest";
import {
  duringRange, faultHistory, minutesOf, overviewLink, placeInOrder, recordNotes, sortSessions, trendDays, trendTitle,
} from "@/lib/station";
import { rankStations } from "@/lib/status";
import { DAY, parseLocal } from "@/lib/time";
import { sessionsIn } from "@/lib/usage";
import { ds, inArea } from "./fixture";

const ranked = rankStations(ds, ds.stations);
const names = (id: string, area?: string) => {
  const place = placeInOrder(ds, area ? rankStations(ds, inArea(area)) : ranked, id);
  return place && [place.previous?.station.id ?? null, place.health.station.id, place.next?.station.id ?? null];
};

describe("placeInOrder", () => {
  it("starts with the most urgent station", () => expect(names("ST-018")).toEqual([null, "ST-018", "ST-033"]));
  it("stays inside the chosen area", () => {
    const place = placeInOrder(ds, rankStations(ds, inArea("Dhanmondi")), "ST-018");
    expect(place?.next?.station.area).toBe("Dhanmondi");
  });
  it("uses every station when this one is outside the area", () => {
    expect(names("ST-018", "Banani")).toEqual(names("ST-018"));
  });
  it("is null for an unknown id", () => expect(names("ST-999")).toBeNull());
});

describe("overviewLink", () => {
  it("keeps the filters and opens this station on the map", () => {
    expect(overviewLink("/?area=Banani&from=2026-12-01&station=ST-001", "ST-033"))
      .toBe("/?area=Banani&from=2026-12-01&station=ST-033");
    expect(overviewLink("/", "ST-033")).toBe("/?station=ST-033");
  });
});

describe("faultHistory", () => {
  const range = { start: parseLocal("2026-12-01"), end: parseLocal("2026-12-03") };
  it("adds faults open now that were reported after the range, and says so", () => {
    expect(faultHistory(ds, "ST-018", range).map((e) => [e.fault.id, e.openNow, e.outsideRange])).toEqual([
      ["F0127", true, true], ["F0056", false, false],
    ]);
  });
  it("leaves out faults that were fixed before the range", () => {
    const last = { start: ds.now - DAY, end: ds.now };
    expect(faultHistory(ds, "ST-018", last).map((e) => e.fault.id)).toEqual(["F0127"]);
  });
  it("lists all 18 faults of ST-022: open ones first, worst first, then the rest by date", () => {
    const history = faultHistory(ds, "ST-022", ds.window);
    expect(history).toHaveLength(18);
    expect(history[0].fault.severity).toBe("critical");
    const firstFixed = history.findIndex((e) => !e.openNow);
    expect(history.slice(firstFixed).some((e) => e.openNow)).toBe(false);
    const times = history.slice(firstFixed).map((e) => e.fault.reportedAt);
    expect(times).toEqual(times.toSorted((a, b) => b - a));
  });
});

describe("trendTitle", () => {
  it("says when sessions stopped, or how many are usual", () => {
    const days = trendDays(ds, ds.stations[0], ds.window);
    expect(trendTitle(days, null)).toBe(`About ${Math.round(days.reduce((sum, d) => sum + d.sessions, 0) / 30)} sessions a day`);
    expect(trendTitle(days, ds.now - 3 * DAY)).toBe("No sessions since 17 Dec");
    expect(trendTitle([], null)).toBe("Sessions each day");
  });
});

describe("trendDays", () => {
  const station = ds.stationById.get("ST-018")!;
  const days = trendDays(ds, station, ds.window);
  it("has every day, including the silent ones at the end", () => {
    expect(days).toHaveLength(30);
    expect(days.slice(-3).map((d) => d.sessions)).toEqual([0, 0, 0]);
  });
  it("puts each fault on the day it was reported", () => {
    const fault = days.find((d) => d.reported.some((f) => f.id === "F0127"));
    expect(fault?.day).toBe(parseLocal("2026-12-17"));
  });
});

describe("duringRange", () => {
  it("reads well for one day and for several", () => {
    const start = parseLocal("2026-12-06");
    expect(duringRange({ start, end: start + DAY })).toBe("on 6 Dec");
    expect(duringRange({ start, end: start + 3 * DAY })).toBe("from 6 Dec to 8 Dec");
  });
});

describe("sessions table", () => {
  const sessions = sessionsIn(ds, ["ST-022"], ds.window);
  it("sorts both ways without changing the original", () => {
    const before = [...sessions];
    const up = sortSessions(sessions, { key: "minutes", descending: false }).map(minutesOf);
    expect(up).toEqual(up.toSorted((a, b) => a - b));
    const down = sortSessions(sessions, { key: "revenue", descending: true });
    expect(down[0].revenue).toBe(Math.max(...sessions.map((s) => s.revenue)));
    expect(sessions).toEqual(before);
  });
  it("keeps the newest first among equal values", () => {
    const rows = sortSessions(sessions, { key: "charger", descending: false }).filter((s) => s.chargerId === "ST-022-C1");
    expect(rows[0].start).toBeGreaterThan(rows[1].start);
  });
  it("tags odd records in words", () => {
    expect(recordNotes(ds.issues, "ST-022").get("S010591")?.[0].tag).toBe("Amount worked out");
    expect(recordNotes(ds.issues, "ST-007").get("S004351")?.[0].tag).toBe("Copy left out");
  });
});
