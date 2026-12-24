"use client";

import type { CSSProperties } from "react";
import { MAP_ID } from "@/components/map/mark-look";
import { TooltipCard } from "@/components/ui/tooltip-card";
import type { HourDemand } from "@/lib/demand";
import { BLOCKS_PER_DAY } from "@/lib/definitions";
import { formatBlock, formatPercent } from "@/lib/format";
import { useDashboard } from "@/lib/use-dashboard";
import { useReducedMotion } from "@/lib/use-reduced-motion";

interface HourBarsProps {
  hours: HourDemand[];
  busiest: number | null;
  /** null for every day. */
  weekday: number | null;
}

/** One bar per two hours, from zero. Pressing a bar shows those hours on the map; pressing it again shows all hours. */
export function HourBars({ hours, busiest, weekday }: HourBarsProps) {
  const { slot, selectSlot, setView } = useDashboard();
  const still = useReducedMotion();
  const top = Math.max(...hours.map((h) => h.utilization)) || 1;

  const press = (block: number, selected: boolean) => {
    if (selected) return selectSlot(null);
    selectSlot({ weekday, block });
    setView("demand");
    // On a tablet the map is above the fold by now. On a desktop it is in view and nothing moves.
    document.getElementById(MAP_ID)?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };

  return (
    <div className="mt-auto pt-9 text-xs">
      <div role="group" aria-label="Charger time in use by hour" className="grid h-32 grid-cols-12 gap-1 border-b border-line">
        {hours.map(({ block, utilization }) => {
          const selected = slot !== null && slot.block === block && slot.weekday === weekday;
          const height = `${(utilization / top) * 100}%`;
          return (
            <button key={block} type="button" aria-pressed={selected} onClick={() => press(block, selected)}
              aria-label={`${formatBlock(block)}: ${formatPercent(utilization, 1)} in use`}
              className="group relative rounded-t-sm hover:bg-ground">
              <span style={{ height, "--delay": `${block * 45}ms` } as CSSProperties}
                className={`grow morph absolute inset-x-0 bottom-0 rounded-t-sm ${
                  block === busiest ? "bg-linear-to-t from-demand-4 to-demand-5" : "bg-demand-2 group-hover:bg-demand-3"
                } ${selected ? "ring-2 ring-ink ring-offset-1 ring-offset-surface" : ""}`} />
              {block === busiest && (
                <span className="absolute left-1/2 bottom-full -translate-x-1/2 pb-1 text-sm font-semibold text-demand-5">
                  {formatPercent(utilization)}
                </span>
              )}
              <span style={{ translate: `-${((block + 0.5) / BLOCKS_PER_DAY) * 100}% 0` }}
                className="pointer-events-none absolute bottom-full left-1/2 z-20 hidden pb-1 text-left group-hover:block group-focus-visible:block">
                <TooltipCard value={`${formatPercent(utilization, 1)} in use`}>{formatBlock(block)}</TooltipCard>
              </span>
            </button>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-1 grid grid-cols-4 text-muted">
        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span>
      </div>
    </div>
  );
}
