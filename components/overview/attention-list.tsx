"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChargerRing } from "@/components/ui/charger-ring";
import { useDashboard } from "@/lib/use-dashboard";
import { AttentionRow } from "./attention-row";

/** How far opening "less urgent" scrolls the list: three rows, so the new ones are seen at once. */
const REVEAL = 210;

/** Stations that need someone today, most urgent first. The others stay behind one button. */
export function AttentionList() {
  const { ranked, href } = useDashboard();
  const [open, setOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) scroller.current?.scrollBy({ top: REVEAL });
  }, [open]);
  const urgent = ranked.filter((h) => h.status === "critical");
  const waiting = ranked.filter((h) => h.status === "warning");

  return (
    <section id="attention" tabIndex={-1} aria-labelledby="attention-title"
      className="flex min-h-0 flex-col border-line px-6 pb-3 pt-5 max-lg:border-t lg:border-l">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="attention-title" className="text-lg font-semibold">Needs attention</h2>
        {urgent.length > 1 && <p className="text-xs text-muted">by urgency, then sales at risk</p>}
      </div>
      {/* Runs to the panel's edges, so a hovered row can be wider than its text. */}
      <div ref={scroller} className="-mx-6 min-h-0 flex-1 px-6 lg:overflow-y-auto">
        {urgent.length > 0 ? (
          <ul className="divide-y divide-line">
            {urgent.map((health, index) => <AttentionRow key={health.station.id} health={health} index={index} to={href(`/stations/${health.station.id}`)} />)}
          </ul>
        ) : (
          <p className="flex h-[70px] items-center gap-4">
            <ChargerRing states={["ok", "ok", "ok", "ok"]} size={40} />
            Nothing urgent.
          </p>
        )}
        {waiting.length > 0 && (
          <div className="border-t border-line">
            <button type="button" aria-expanded={open} aria-controls="waiting-list" onClick={() => setOpen(!open)}
              className="-mx-3 flex h-11 w-[calc(100%+24px)] items-center gap-4 rounded-lg px-3 text-muted hover:bg-ground hover:text-ink">
              <span className="grid w-10 place-items-center">
                <ChargerRing states={waiting[0].chargers.map((c) => c.state)} size={22} />
              </span>
              {waiting.length} less urgent
              <ChevronDown size={16} aria-hidden="true" className={`ml-auto ${open ? "rotate-180" : ""}`} />
            </button>
            <ul id="waiting-list" hidden={!open} className="divide-y divide-line">
              {waiting.map((health) => <AttentionRow key={health.station.id} health={health} compact to={href(`/stations/${health.station.id}`)} />)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
