import { describe, expect, it } from "vitest";
import { isDefault, presetRange, resolveFilters, toDay } from "@/lib/filters";
import {
  formatBlock, formatChange, formatDateTime, formatElapsed, formatRange, formatTaka, formatTakaExact, formatWeekday, joinWords, numberWord, plural,
} from "@/lib/format";
import { headline } from "@/lib/headline";
import { rankStations } from "@/lib/status";
import { DAY, HOUR, parseLocal } from "@/lib/time";
import { ds, inArea } from "./fixture";

describe("headline", () => {
  const ranked = rankStations(ds, ds.stations);
  it("many", () => expect(headline(ranked, null)).toEqual({
    lead: "Five stations need a technician today.", detail: "Start with Dhanmondi Plaza 18.",
  }));
  it("one", () => expect(headline(ranked.slice(0, 1), null)).toEqual({
    lead: "One station needs a technician today.", detail: "Go to Dhanmondi Plaza 18.",
  }));
  it("one area", () => expect(headline(rankStations(ds, inArea("Banani")), "Banani")).toEqual({
    lead: "One station in Banani needs a technician today.", detail: "Go to Banani Plaza 33.",
  }));
  it("zero, with and without lesser problems", () => {
    expect(headline(rankStations(ds, inArea("Gulshan")), "Gulshan")).toEqual({
      lead: "No station in Gulshan needs a technician today.", detail: "Three can wait until later this week.",
    });
    expect(headline(ranked.filter((h) => h.status === "healthy"), null).detail).toBe("Every station is healthy.");
  });
});

describe("filters", () => {
  const read = (area: string | null, from: string | null, to: string | null) => resolveFilters({ area, from, to }, ds);
  it("reads a valid link, with the last day included", () => {
    const filters = read("Mirpur", "2026-12-01", "2026-12-07");
    expect(filters).toEqual({ area: "Mirpur", range: { start: parseLocal("2026-12-01"), end: parseLocal("2026-12-08") } });
    expect(isDefault(filters, ds)).toBe(false);
  });
  it.each([
    [null, null, null], ["Nowhere", "junk", "2026-12-07"], [null, "2026-12-07", "2026-12-01"],
    [null, "2020-01-01", "2026-12-07"], [null, "2026-12-01", "2030-01-01"], [null, "2026-12-01", null],
  ])("falls back to the whole window for %s, %s, %s", (area, from, to) => {
    const filters = read(area, from, to);
    expect(filters).toEqual({ area: null, range: ds.window });
    expect(isDefault(filters, ds)).toBe(true);
  });
  it("offers preset ranges that end now and never start before the data", () => {
    expect(toDay(presetRange(ds, 7).start)).toBe("2026-12-13");
    expect(presetRange(ds, 90)).toEqual(ds.window);
  });
});

describe("format", () => {
  it("money", () => {
    expect([812, 999.7, 49_358, 99_960, 4_883_250, -49_358].map(formatTaka)).toEqual(["৳812", "৳1.0k", "৳49.4k", "৳100k", "৳4.88M", "−৳49.4k"]);
    expect(formatTakaExact(4_883_250.4)).toBe("৳4,883,250");
  });
  it("change", () => expect([0.034, -0.012, 0.0001].map(formatChange)).toEqual(["+3.4%", "−1.2%", "0.0%"]));
  it("time", () => {
    expect(formatRange(presetRange(ds, 7))).toBe("13 Dec to 19 Dec");
    expect(formatRange(presetRange(ds, 1))).toBe("19 Dec");
    expect(formatDateTime(ds.now)).toBe("20 Dec, 00:00");
    expect([formatBlock(9), formatBlock(11)]).toEqual(["18:00 to 20:00", "22:00 to 24:00"]);
    expect([formatWeekday(0), formatWeekday(5, "long")]).toEqual(["Sun", "Friday"]);
    expect([3.1 * DAY, DAY, 16 * HOUR, HOUR, 60_000].map(formatElapsed)).toEqual(["3 days", "1 day", "16 hours", "1 hour", "under an hour"]);
  });
  it("words", () => {
    expect([numberWord(5), numberWord(13)]).toEqual(["five", "13"]);
    expect([plural(1, "charger"), plural(1200, "session")]).toEqual(["1 charger", "1,200 sessions"]);
    expect([joinWords(["C1"]), joinWords(["C1", "C2", "C3"])]).toEqual(["C1", "C1, C2 and C3"]);
  });
});
