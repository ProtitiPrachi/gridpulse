import { describe, expect, it } from "vitest";
import { cleanExport, mergeIntervals } from "@/lib/clean";
import { parseExport } from "@/lib/schema";
import type { IssueKind } from "@/lib/types";
import { ds, raw } from "./fixture";

const issues = (kind: IssueKind) => ds.issues.filter((i) => i.kind === kind);

describe("parseExport", () => {
  it("names the place that is wrong", () => {
    expect(() => parseExport({ ...raw, faults: undefined })).toThrow(/faults/);
    expect(() => parseExport("not json")).toThrow(/top level/);
  });
  it("rejects a second date format rather than guessing", () => {
    const session = { ...raw.sessions[0], start: "04/12/2026 20:09" };
    expect(() => parseExport({ ...raw, sessions: [session] })).toThrow(/sessions\.0\.start/);
  });
});

describe("cleanExport", () => {
  it("records one issue for every anomaly", () => {
    expect(issues("duplicate")).toHaveLength(12);
    expect(issues("negative-energy")).toHaveLength(6);
    expect(issues("zero-duration")).toHaveLength(4);
    expect(issues("missing-revenue")).toHaveLength(9);
    expect(issues("future-fix").map((i) => i.recordId).sort()).toEqual(["F0053", "F0125"]);
    expect(ds.issues).toHaveLength(33);
    expect(ds.issues.every((i) => i.reason.endsWith("."))).toBe(true);
  });
  it("leaves out copies and keeps everything else", () => {
    expect(ds.sessions).toHaveLength(raw.sessions.length - 12);
    expect(new Set(ds.sessions.map((s) => s.id)).size).toBe(ds.sessions.length);
    expect(ds.sessions.every((s) => s.kwh > 0 && s.revenue > 0 && s.end >= s.start)).toBe(true);
  });
  it("corrects a negative energy and fills a blank amount from energy and price", () => {
    expect(ds.sessions.find((s) => s.id === "S004297")).toMatchObject({ kwh: 31.31, issues: ["negative-energy"] });
    expect(ds.sessions.find((s) => s.id === "S013848")?.revenue).toBeCloseTo(18.77 * 30, 6);
  });
  it("treats a fault fixed after the data ends as open", () => {
    expect(ds.faults.find((f) => f.id === "F0053")).toMatchObject({ resolvedAt: null, ticket: { technician: "Sumaiya" } });
  });
  it("does not change the raw export", () => {
    const before = JSON.stringify(raw.sessions.slice(0, 500));
    cleanExport(raw);
    expect(JSON.stringify(raw.sessions.slice(0, 500))).toBe(before);
  });
});

describe("mergeIntervals", () => {
  it("merges overlaps, keeps touching intervals apart and ignores empty ones", () => {
    const input = [{ start: 0, end: 10 }, { start: 5, end: 8 }, { start: 9, end: 12 }, { start: 12, end: 14 }, { start: 20, end: 20 }];
    expect(mergeIntervals(input)).toEqual({ merged: [{ start: 0, end: 12 }, { start: 12, end: 14 }], overlaps: 2 });
  });
  it("finds the overlaps in the export", () => expect(ds.overlappingSessions).toBe(3239));
});
