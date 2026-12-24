"use client";

import { Calendar, ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { parseDay, presetRange, toDay } from "@/lib/filters";
import { formatRange, plural } from "@/lib/format";
import { DAY } from "@/lib/time";
import type { Dataset, Interval } from "@/lib/types";
import { controlClass, menuClass, optionClass } from "./control-styles";

const PRESETS = [7, 14, 30];

interface DateRangeProps {
  ds: Dataset;
  value: Interval;
  onChange: (range: Interval) => void;
}

export function DateRange({ ds, value, onChange }: DateRangeProps) {
  const [open, setOpen] = useState(false);
  const choose = (range: Interval) => {
    onChange(range);
    setOpen(false);
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={`Date range, ${formatRange(value)}`} className={controlClass}>
        <Calendar size={16} aria-hidden="true" />
        {formatRange(value)}
        <ChevronDown size={16} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content aria-label="Date range" align="start" sideOffset={4} className={`${menuClass} w-72`}>
          {PRESETS.map((days) => {
            const range = presetRange(ds, days);
            const active = range.start === value.start && range.end === value.end;
            return (
              <button key={days} type="button" aria-pressed={active} onClick={() => choose(range)}
                className={`${optionClass} ${active ? "font-semibold" : ""}`}>
                Last {days} days
                <span className="ml-auto text-muted">{formatRange(range)}</span>
              </button>
            );
          })}
          <CustomRange ds={ds} value={value} onApply={onChange} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Both ends apply as soon as they are valid. Moving one past the other brings the other along. */
function CustomRange({ ds, value, onApply }: { ds: Dataset; value: Interval; onApply: (range: Interval) => void }) {
  const [days, setDays] = useState({ from: toDay(value.start), to: toDay(value.end - DAY) });
  const limits = { min: toDay(ds.window.start), max: toDay(ds.window.end - DAY) };
  const inData = (day: string) => day >= limits.min && day <= limits.max;
  const valid = inData(days.from) && inData(days.to);

  const change = (end: "from" | "to", day: string) => {
    const next = { ...days, [end]: day };
    if (inData(day) && next.from > next.to) next.from = next.to = day;
    setDays(next);
    if (inData(next.from) && inData(next.to)) onApply({ start: parseDay(next.from), end: parseDay(next.to) + DAY });
  };

  const field = "h-10 w-full rounded-md border border-line bg-surface px-2 text-sm text-ink tap:h-11";
  return (
    <div className="mt-1 grid grid-cols-2 gap-2 border-t border-line p-3">
      <label className="grid gap-1 text-muted">From
        <input type="date" {...limits} value={days.from} onChange={(e) => change("from", e.target.value)} className={field} />
      </label>
      <label className="grid gap-1 text-muted">To
        <input type="date" {...limits} value={days.to} onChange={(e) => change("to", e.target.value)} className={field} />
      </label>
      <p role="status" className="col-span-2 text-muted">
        {valid ? `Showing ${plural((value.end - value.start) / DAY, "day")}` : `The data covers ${formatRange(ds.window)}.`}
      </p>
    </div>
  );
}
