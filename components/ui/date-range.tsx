"use client";

import { Calendar, ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { parseDay, presetRange, toDay } from "@/lib/filters";
import { formatRange } from "@/lib/format";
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
          <CustomRange ds={ds} value={value} onApply={choose} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function CustomRange({ ds, value, onApply }: { ds: Dataset; value: Interval; onApply: (range: Interval) => void }) {
  const [from, setFrom] = useState(toDay(value.start));
  const [to, setTo] = useState(toDay(value.end - DAY));
  const range = { start: parseDay(from), end: parseDay(to) + DAY };
  const problem = Number.isNaN(range.start) || Number.isNaN(range.end) ? "Choose both dates."
    : range.start >= range.end ? "The first day must come before the last."
    : range.start < ds.window.start || range.end > ds.window.end ? `The data covers ${formatRange(ds.window)}.`
    : null;
  const limits = { min: toDay(ds.window.start), max: toDay(ds.window.end - DAY) };
  const field = "h-10 w-full rounded-md border border-line bg-surface px-2 text-sm text-ink tap:h-11";
  return (
    <form className="mt-1 grid grid-cols-2 gap-2 border-t border-line p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!problem) onApply(range);
      }}>
      <label className="grid gap-1 text-muted">From
        <input type="date" {...limits} value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
      </label>
      <label className="grid gap-1 text-muted">To
        <input type="date" {...limits} value={to} onChange={(e) => setTo(e.target.value)} className={field} />
      </label>
      {problem && <p role="alert" className="col-span-2 text-ink">{problem}</p>}
      <button type="submit" disabled={problem !== null}
        className="col-span-2 h-10 rounded-md bg-ink font-medium text-surface disabled:opacity-40 tap:h-11">
        Show these days
      </button>
    </form>
  );
}
