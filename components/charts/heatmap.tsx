"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { HeatCell, Slot } from "@/lib/demand";
import { BLOCKS_PER_DAY } from "@/lib/definitions";
import { formatWeekday } from "@/lib/format";
import { demandLevel } from "@/lib/overview";
import { MAP_ID } from "@/components/map/mark-look";
import { useDashboard } from "@/lib/use-dashboard";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { CellTooltip, describeCell } from "./cell-tooltip";
import { LEVEL_CLASS } from "@/components/ui/level-class";

const HOUR_TICKS = ["00:00", "06:00", "12:00", "18:00"];

/** How far each arrow key moves, as [weekdays, blocks]. */
const MOVES: Record<string, [number, number]> = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
};

interface HeatmapProps {
  /** All 84 cells, Sunday 00:00 first. */
  cells: HeatCell[];
  /** Utilization at the dark end of the scale. */
  top: number;
  /** Where the Tab key lands first. */
  start: Slot;
}

/**
 * Weekday by two-hour block. Tab enters it once and arrow keys move inside, so 84 buttons are one stop.
 * Pressing a cell shows the demand map for those hours; pressing it again shows all hours.
 */
export function Heatmap({ cells, top, start }: HeatmapProps) {
  const { slot, selectSlot, setView } = useDashboard();
  const still = useReducedMotion();
  const grid = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState((start.weekday ?? 0) * BLOCKS_PER_DAY + start.block);
  const [hinted, setHinted] = useState<number | null>(null);

  const isSelected = (cell: HeatCell) =>
    slot !== null && slot.block === cell.block && (slot.weekday === null || slot.weekday === cell.weekday);

  const press = (cell: HeatCell) => {
    if (cell.days === 0) return;
    if (isSelected(cell)) return selectSlot(null);
    selectSlot({ weekday: cell.weekday, block: cell.block });
    setView("demand");
    // On a tablet the map is above the fold by now. On a desktop it is in view and nothing moves.
    document.getElementById(MAP_ID)?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setHinted(null);
    const move = MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    const weekday = Math.min(6, Math.max(0, cells[current].weekday + move[0]));
    const block = Math.min(BLOCKS_PER_DAY - 1, Math.max(0, cells[current].block + move[1]));
    // The buttons are in the same order as the cells. Focusing one also makes it current.
    grid.current?.querySelectorAll("button")[weekday * BLOCKS_PER_DAY + block]?.focus();
  };

  return (
    <div className="mt-3 grid grid-cols-[32px_1fr] gap-x-1 text-xs text-muted">
      <div aria-hidden="true" className="grid grid-rows-7 items-center gap-0.5">
        {Array.from({ length: 7 }, (_, weekday) => <span key={weekday}>{formatWeekday(weekday)}</span>)}
      </div>
      <div ref={grid} role="group" aria-label="Charger time in use by weekday and hour. Arrow keys move between hours."
        onKeyDown={onKeyDown} style={{ "--delay": "900ms" } as CSSProperties}
        className="draw relative grid grid-cols-12 gap-0.5">
        {cells.map((cell, index) => (
          <button key={index} type="button" tabIndex={index === current ? 0 : -1}
            aria-label={describeCell(cell)} aria-pressed={isSelected(cell)} aria-disabled={cell.days === 0}
            onClick={() => press(cell)}
            onFocus={() => { setCurrent(index); setHinted(index); }}
            onBlur={() => setHinted(null)}
            onPointerEnter={() => setHinted(index)}
            // A finger lifting also "leaves"; keep the label then, so a tap can be read.
            onPointerLeave={(event) => { if (event.pointerType === "mouse") setHinted(null); }}
            className={`morph h-5 rounded-sm tap:h-11 pointer-coarse:h-11 ${
              cell.days === 0 ? "border border-line" : LEVEL_CLASS[demandLevel(cell.utilization, top)]
            } ${isSelected(cell) ? "z-10 ring-2 ring-ink ring-offset-1 ring-offset-surface" : ""}`} />
        ))}
        {hinted !== null && <CellTooltip cell={cells[hinted]} />}
      </div>
      <div aria-hidden="true" className="col-start-2 mt-1 grid grid-cols-4">
        {HOUR_TICKS.map((tick) => <span key={tick}>{tick}</span>)}
      </div>
    </div>
  );
}
