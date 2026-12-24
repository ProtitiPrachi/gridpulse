"use client";

import { useState } from "react";
import { ChargerRing } from "@/components/ui/charger-ring";
import { formatDateTime } from "@/lib/format";
import type { ChargerHealth, ChargerState, StationHealth } from "@/lib/status";

const STATE_WORDS: Record<ChargerState, string> = {
  down: "Stopped selling",
  critical: "Critical fault, unassigned, still selling",
  warning: "Fault, less urgent",
  ok: "Working",
};
/** Short enough for the hole in the ring. */
const RING_WORDS: Record<ChargerState, string> = { down: "Stopped", critical: "Critical", warning: "Fault", ok: "Working" };
const STATE_CLASS: Record<ChargerState, string> = {
  down: "font-semibold text-critical",
  critical: "font-semibold text-critical",
  warning: "font-semibold text-warning",
  ok: "text-ink",
};

/** Two states cover two cases each: amber may be a critical fault somebody already has, and grey a minor open one. */
function wordsFor({ state, openFaults }: ChargerHealth): string {
  if (state === "warning" && openFaults.some((f) => f.severity === "critical")) return "Critical fault, assigned";
  if (state === "ok" && openFaults.length > 0) return "Working, minor fault";
  return STATE_WORDS[state];
}

/** The station's ring, large, beside one row per charger. Pointing at a segment or a row marks both. */
export function ChargersPanel({ health }: { health: StationHealth }) {
  const [marked, setMarked] = useState<number | null>(null);
  const states = health.chargers.map((c) => c.state);
  // A charger with a fault that still sells counts here. Only a silent one does not.
  const selling = states.filter((state) => state !== "down").length;

  const pointed = marked === null ? null : health.chargers[marked];

  return (
    <section aria-labelledby="chargers-title"
      className="grid items-center gap-6 rounded-panel border border-line bg-surface p-6 shadow-panel lg:grid-cols-3">
      <div className="relative mx-auto my-6">
        <ChargerRing states={states} size={224} cross={false} labels highlighted={marked} onHighlight={setMarked} />
        <p className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          {pointed ? (
            <>
              <span className="text-4xl font-semibold">{pointed.charger.label}</span>{" "}
              <span className={`text-sm ${STATE_CLASS[pointed.state]}`}>{RING_WORDS[pointed.state]}</span>
            </>
          ) : (
            <>
              <span className="text-4xl font-semibold">{selling}</span>{" "}
              <span className="text-sm text-muted">of {states.length} selling</span>
            </>
          )}
        </p>
      </div>

      <div className="lg:col-span-2">
        <div className="flex items-baseline justify-between px-3 pb-2">
          <h2 id="chargers-title" className="text-lg font-semibold">Chargers <span className="font-normal text-muted">now</span></h2>
          <span aria-hidden="true" className="text-xs text-muted">Last session</span>
        </div>
        <ul className="divide-y divide-line border-t border-line">
          {health.chargers.map((item, index) => (
            <li key={item.charger.id}
              onPointerEnter={() => setMarked(index)} onPointerLeave={() => setMarked(null)}
              className={`partner grid min-h-12 rounded-lg px-3 grid-cols-[24px_2rem_6rem_1fr_auto] items-center gap-x-4 lg:grid-cols-[24px_2rem_1fr_2fr_1fr] max-lg:min-h-14 ${marked === index ? "bg-demand-0 ring-2 ring-inset ring-demand-5" : ""}`}>
              <ChargerRing states={states} size={24} cross={false} highlighted={index} />
              <span className="font-semibold">{item.charger.label}</span>
              <span className="text-muted">{item.charger.type}</span>
              <span className={STATE_CLASS[item.state]}>{wordsFor(item)}</span>
              <span className="text-right">
                <span className="sr-only">Last session </span>
                {item.lastSessionAt === null ? "None in this data" : formatDateTime(item.lastSessionAt)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
