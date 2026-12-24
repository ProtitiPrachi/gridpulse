import { readFileSync } from "node:fs";
import { cleanExport } from "@/lib/clean";
import { parseExport } from "@/lib/schema";

const json: unknown = JSON.parse(readFileSync("public/data/gridpulse-data.json", "utf8"));

/** The real export, so the tests prove what the app shows. */
export const raw = parseExport(json);
export const ds = cleanExport(raw);
export const inArea = (area: string) => ds.stations.filter((s) => s.area === area);
