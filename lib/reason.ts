import { capitalize, chargerLabel, formatDateTime, formatDay, formatFault, joinWords, plural } from "./format";
import type { Fault, Station } from "./types";

/** What status.ts knows about a station when it is time to put it into words. */
export interface Situation {
  station: Station;
  offline: boolean;
  /** Labels of silent chargers. */
  silent: string[];
  /** Last session start of the silent chargers, or null if they never had one. */
  silentSince: number | null;
  leadFault: Fault | null;
  /** Open faults of the same severity as the lead fault, and assigned or unassigned like it. */
  leadFaults: Fault[];
  openFaultCount: number;
  /** Critical faults somebody already has, beside a lead fault nobody has. */
  otherCriticals: number;
}

interface Wording {
  reason: string;
  shortReason: string;
}

/** Puts a station's status into words. A charger is called silent only when it is, never because it has a fault. */
export function describe(situation: Situation): Wording {
  const { offline, leadFault, silent, openFaultCount } = situation;
  if (offline) return describeOffline(situation);
  if (leadFault) return describeFaults(situation, leadFault);
  if (silent.length > 0) return describeSilent(situation);
  if (openFaultCount === 0) return { reason: "No open faults.", shortReason: "No open faults" };
  const minor = plural(openFaultCount, "minor open fault");
  return { reason: `${minor}, nothing urgent.`, shortReason: minor };
}

function describeOffline({ station, silentSince, leadFault }: Situation): Wording {
  const count = station.chargers.length;
  const who = count === 1 ? "The only charger" : count === 2 ? "Both chargers" : `All ${count} chargers`;
  const cause = leadFault ? `${formatFault(leadFault.code)}, ${owner([leadFault])}.` : "No fault reported.";
  return { reason: `${who} stopped selling. ${lastSession(silentSince)} ${cause}`, shortReason: `${who} stopped selling` };
}

function describeSilent({ station, silent, silentSince }: Situation): Wording {
  return {
    reason: `${joinWords(silent)} stopped selling. ${lastSession(silentSince)} No serious fault reported.`,
    shortReason: `${silent.length} of ${station.chargers.length} chargers stopped selling`,
  };
}

function describeFaults({ leadFaults, otherCriticals, silent }: Situation, lead: Fault): Wording {
  const others = otherCriticals > 0 ? ` ${plural(otherCriticals, "more critical fault")} already assigned.` : "";
  const quiet = silent.length > 0 ? ` ${joinWords(silent)} stopped selling.` : "";
  const level = lead.severity === "critical" ? "critical" : "high-severity";
  const where = joinWords([...new Set(leadFaults.map((f) => chargerLabel(f.chargerId)))].sort());
  const who = owner(leadFaults);
  if (leadFaults.length === 1) {
    const name = formatFault(lead.code);
    return {
      reason: `${capitalize(level)} ${name.toLowerCase()} on ${where} since ${formatDay(lead.reportedAt)}, ${who}.${others}${quiet}`,
      shortReason: `${name}, ${lead.ticket ? who : "unassigned"}`,
    };
  }
  const oldest = Math.min(...leadFaults.map((f) => f.reportedAt));
  const faults = `${leadFaults.length} ${level} faults`;
  return {
    reason: `${faults} on ${where}, the oldest since ${formatDay(oldest)}, ${who}.${others}${quiet}`,
    shortReason: `${faults}, ${leadFaults.every((f) => f.ticket) ? "all assigned" : "unassigned"}`,
  };
}

/** "nobody assigned", "Rakib assigned" or "Rakib and Sumaiya assigned". */
function owner(faults: Fault[]): string {
  const names = [...new Set(faults.flatMap((f) => f.ticket?.technician ?? []))].sort();
  return names.length === 0 ? "nobody assigned" : `${joinWords(names)} assigned`;
}

const lastSession = (at: number | null): string =>
  at === null ? "No session in this data." : `Last session began ${formatDateTime(at)}.`;
