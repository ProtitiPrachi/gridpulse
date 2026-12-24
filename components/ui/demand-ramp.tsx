import { formatPercent } from "@/lib/format";
import { LEVEL_CLASS } from "./level-class";

/** The key to the six demand colours, from 0% to the top of the scale. */
export function DemandRamp({ top }: { top: number }) {
  return (
    <span className="flex items-center gap-1">
      0%
      <span className="flex overflow-hidden rounded-sm" aria-hidden="true">
        {LEVEL_CLASS.map((level) => <span key={level} className={`h-2 w-4 ${level}`} />)}
      </span>
      {formatPercent(top)}
    </span>
  );
}
