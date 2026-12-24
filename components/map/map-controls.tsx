import type { ReactNode } from "react";
import type { Slot } from "@/lib/demand";
import { formatBlock, formatPercent, formatWeekday } from "@/lib/format";
import { DEMAND_FILL } from "./mark-look";

type View = "health" | "demand";
const VIEWS: { value: View; label: string }[] = [
  { value: "health", label: "Health" },
  { value: "demand", label: "Demand" },
];

/** Two radio buttons that look like one switch. The arrow keys work because the inputs are real. */
export function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <fieldset className="flex rounded-lg bg-surface p-1 shadow-lg">
      <legend className="sr-only">Map shows</legend>
      {VIEWS.map(({ value, label }) => (
        <label key={value}
          className="flex h-8 cursor-pointer items-center rounded-md px-3 text-sm font-medium text-muted hover:text-ink has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-demand-5 max-lg:h-11">
          <input type="radio" name="map-view" value={value} checked={view === value} onChange={() => onChange(value)} className="sr-only" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

interface DemandLegendProps {
  /** Share of charger time at the dark end of the ramp. */
  top: number;
  slot: Slot | null;
  onClear: () => void;
}

export function DemandLegend({ top, slot, onClear }: DemandLegendProps) {
  return (
    <div className="grid gap-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted shadow-lg">
      <Row>
        Fewer sessions
        <span className="size-2 rounded-full border border-muted" />
        <span className="size-4 rounded-full border border-muted" />
        More
      </Row>
      <Row>
        0%
        <span className="flex overflow-hidden rounded-sm">
          {DEMAND_FILL.map((fill) => <span key={fill} className={`h-2 w-3 ${fill}`} />)}
        </span>
        {formatPercent(top)} in use
      </Row>
      <Row>
        <span className="font-medium text-ink">{slot ? slotName(slot) : "All hours"}</span>
        {slot && (
          <button type="button" onClick={onClear}
            className="rounded-sm text-demand-5 underline underline-offset-2 max-lg:-my-2 max-lg:min-h-11 max-lg:px-2">
            Clear
          </button>
        )}
      </Row>
    </div>
  );
}

const Row = ({ children }: { children: ReactNode }) => <p className="flex items-center gap-2">{children}</p>;

/** "Sunday, 18:00 to 20:00", or only the hours when every day counts. */
function slotName({ weekday, block }: Slot): string {
  return weekday === null ? formatBlock(block) : `${formatWeekday(weekday, "long")}, ${formatBlock(block)}`;
}
