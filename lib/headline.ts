import { capitalize, numberWord } from "./format";
import type { StationHealth } from "./status";

/** The sentence at the top of the page: how many stations need someone today, and where to start. */
export function headline(ranked: StationHealth[], scope: string | null): { lead: string; detail: string } {
  const urgent = ranked.filter((h) => h.status === "critical");
  const place = scope ? ` in ${scope}` : "";

  if (urgent.length === 0) {
    const waiting = ranked.filter((h) => h.status === "warning").length;
    return {
      lead: `No station${place} needs a technician today.`,
      detail: waiting === 0
        ? "Every station is healthy."
        : `${capitalize(numberWord(waiting))} can wait until later this week.`,
    };
  }

  const count = capitalize(numberWord(urgent.length));
  const [first] = urgent;
  return urgent.length === 1
    ? { lead: `${count} station${place} needs a technician today.`, detail: `Go to ${first.station.name}.` }
    : { lead: `${count} stations${place} need a technician today.`, detail: `Start with ${first.station.name}.` };
}
