import { Info } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { ChargerRing } from "@/components/ui/charger-ring";
import { menuClass } from "@/components/ui/control-styles";
import type { Slot } from "@/lib/demand";
import { formatBlock, formatPercent, formatWeekday, plural } from "@/lib/format";
import { LEVEL_CLASS } from "@/components/ui/level-class";
import type { ChargerState } from "@/lib/status";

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
          className="flex h-8 cursor-pointer items-center rounded-md px-3 text-sm font-medium text-muted hover:text-ink has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-demand-5 tap:h-11">
          <input type="radio" name="map-view" value={value} checked={view === value} onChange={() => onChange(value)} className="sr-only" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

const RINGS: { states: ChargerState[]; meaning: string }[] = [
  { states: ["down", "down", "down"], meaning: "Whole station stopped selling" },
  { states: ["critical", "ok", "ok"], meaning: "Critical fault, nobody assigned" },
  { states: ["warning", "ok", "ok"], meaning: "Fault that is assigned or less serious" },
  { states: ["ok", "ok", "ok"], meaning: "Working" },
];

/** What the rings mean. Behind a button, because the list beside the map already says it in words. */
export function RingKey() {
  return (
    <Popover.Root>
      <Popover.Trigger aria-label="What the rings mean"
        className="grid size-10 place-items-center rounded-lg bg-surface text-muted shadow-lg hover:text-ink tap:size-13">
        <Info size={18} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content aria-label="What the rings mean" align="start" sideOffset={8} className={menuClass}>
          <p className="px-3 pt-2 font-semibold">Each segment is one charger</p>
          <ul className="grid gap-2 px-3 py-2">
            {RINGS.map(({ states, meaning }) => (
              <li key={meaning} className="flex items-center gap-3">
                <ChargerRing states={states} size={28} /> {meaning}
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface DemandLegendProps {
  /** Sessions at the busiest station, which is the largest circle. */
  most: number;
  /** Share of charger time at the dark end of the ramp. */
  top: number;
  slot: Slot | null;
  onClear: () => void;
}

export function DemandLegend({ most, top, slot, onClear }: DemandLegendProps) {
  return (
    <div className="grid gap-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted shadow-lg">
      <Row>
        <span className="size-2 rounded-full border border-muted" />
        <span className="size-10 rounded-full border border-muted" />
        {plural(most, "session")}
      </Row>
      <Row>
        0%
        <span className="flex overflow-hidden rounded-sm">
          {LEVEL_CLASS.map((fill) => <span key={fill} className={`h-2 w-3 ${fill}`} />)}
        </span>
        {formatPercent(top)} in use
      </Row>
      <Row>
        <span className="font-medium text-ink">{slot ? slotName(slot) : "All hours"}</span>
        {slot && (
          <button type="button" onClick={onClear}
            className="rounded-sm text-demand-5 underline underline-offset-2 tap:-my-2 tap:min-h-11 tap:px-2">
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
