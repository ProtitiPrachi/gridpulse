/** Prints what is in the raw export and the result of every data check. Run with `npm run audit`. */
import { readFileSync } from "node:fs";
import { cleanExport } from "../lib/clean";
import { formatDateTime, formatNumber } from "../lib/format";
import { parseExport } from "../lib/schema";
import { thisWeek, totals } from "../lib/metrics";
import { rankStations, type Status } from "../lib/status";
import { replaySilence, runChecks, unmergedUtilization } from "./checks";

const json: unknown = JSON.parse(readFileSync("public/data/gridpulse-data.json", "utf8"));
const raw = parseExport(json);
const ds = cleanExport(raw);

const heading = (text: string) => console.log(`\n${text}\n${"-".repeat(text.length)}`);
const spread = (label: string, values: number[], unit: string) => {
  const sorted = values.toSorted((a, b) => a - b);
  const at = (q: number) => sorted[Math.round(q * (sorted.length - 1))].toFixed(1);
  console.log(`  ${label.padEnd(22)} min ${at(0)}, median ${at(0.5)}, 99% ${at(0.99)}, max ${at(1)} ${unit}`);
};

heading("Schema and row counts");
for (const key of ["stations", "chargers", "sessions", "faults", "tickets"] as const) {
  console.log(`  ${key.padEnd(9)} ${formatNumber(raw[key].length).padStart(6)}   ${Object.keys(raw[key][0]).join(", ")}`);
}
console.log("  There is no charger status field, so status has to be worked out (see lib/status.ts).");
console.log(`  Areas: ${ds.areas.map((a) => `${a} ${ds.stations.filter((s) => s.area === a).length}`).join(", ")}`);
console.log(`  Charger types: ${[...new Set(raw.chargers.map((c) => c.type))].join(", ")}`);

heading("Date range");
const starts = raw.sessions.map((s) => s.start).sort();
console.log(`  Stated period:  ${raw.meta.period}`);
console.log(`  Session starts: ${starts[0]} to ${starts[starts.length - 1]}`);
console.log(`  Now:            ${formatDateTime(ds.now)}`);

heading("Value ranges, sessions");
spread("Duration", raw.sessions.map((s) => (Date.parse(s.end) - Date.parse(s.start)) / 60_000), "min");
spread("Energy", raw.sessions.map((s) => s.energy_kwh), "kWh");
spread("Amount", raw.sessions.flatMap((s) => s.revenue_bdt ?? []), "taka");
spread("Station price", raw.stations.map((s) => s.price_per_kwh_bdt), "taka per kWh");

heading("Checks");
for (const { label, found } of runChecks(raw, ds)) {
  const result = found.length === 0 ? "none" : `${formatNumber(found.length)}, e.g. ${found[0]}`;
  console.log(`  ${found.length === 0 ? " " : "!"} ${label.padEnd(58)} ${result}`);
}

heading("Why overlaps are merged and silence has two conditions");
const week = thisWeek(ds);
const percent = (share: number) => `${(share * 100).toFixed(1)}%`;
console.log(`  Utilization this week: ${percent(totals(ds, ds.stations, week).utilization)} merged, ${percent(unmergedUtilization(ds, week))} if overlaps were added up`);
const replay = replaySilence(ds);
console.log(`  Replayed on every earlier day, ${formatNumber(replay.checks)} charger checks:`);
console.log(`    24 hours alone would wrongly call ${replay.dayOnlyChargers} chargers silent at some point`);
console.log(`    both conditions are wrong in ${replay.falseAlarms} checks`);

heading("Changes made while cleaning");
for (const [kind, issues] of Map.groupBy(ds.issues, (i) => i.kind)) {
  console.log(`  ${kind.padEnd(16)} ${String(issues.length).padStart(3)} ${issues[0].action.padEnd(9)} ${issues[0].recordId}: ${issues[0].reason}`);
}

heading("Station status");
const ranked = rankStations(ds, ds.stations);
const count = (status: Status) => ranked.filter((h) => h.status === status).length;
console.log(`  ${count("critical")} critical, ${count("warning")} warning, ${count("healthy")} healthy`);
for (const h of ranked.filter((r) => r.status !== "healthy")) {
  console.log(`  ${h.status.padEnd(8)} ${h.station.id} ${h.station.name.padEnd(21)} ${h.reason}`);
}
