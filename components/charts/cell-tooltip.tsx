import { TooltipCard } from "@/components/ui/tooltip-card";
import { BLOCKS_PER_DAY } from "@/lib/definitions";
import { formatBlock, formatPercent, formatWeekday } from "@/lib/format";
import type { HeatCell } from "@/lib/metrics";

const cellTime = (cell: HeatCell): string => `${formatWeekday(cell.weekday, "long")}, ${formatBlock(cell.block)}`;
const cellValue = (cell: HeatCell): string =>
  cell.days === 0 ? "Not in these dates" : `${formatPercent(cell.utilization, 1)} in use`;

/** What a screen reader says for a cell. */
export const describeCell = (cell: HeatCell): string => `${cellTime(cell)}: ${cellValue(cell)}`;

/** Sits just above its cell and leans inwards near the edges, so it never leaves the chart. */
export function CellTooltip({ cell }: { cell: HeatCell }) {
  const across = ((cell.block + 0.5) / BLOCKS_PER_DAY) * 100;
  return (
    <div className="pointer-events-none absolute z-20 pb-1"
      style={{ left: `${across}%`, bottom: `${((7 - cell.weekday) / 7) * 100}%`, translate: `-${across}% 0` }}>
      <TooltipCard value={cellValue(cell)}>{cellTime(cell)}</TooltipCard>
    </div>
  );
}
