"use client";

import { Popover } from "radix-ui";
import { formatNumber, plural } from "@/lib/format";
import type { Dataset, Issue } from "@/lib/types";
import { menuClass } from "./control-styles";

const ACTION: Record<Issue["action"], string> = {
  excluded: "left out",
  corrected: "corrected",
  flagged: "kept and marked",
};

/** Quiet link to what was wrong in the export and what was done about it. */
export function DataNotes({ ds }: { ds: Dataset }) {
  const groups = [...Map.groupBy(ds.issues, (issue) => issue.kind).values()];
  // Only excluded records leave the totals; the rest are explained inside.
  const setAside = ds.issues.filter((issue) => issue.action === "excluded").length;
  if (setAside === 0) return null;
  return (
    <Popover.Root>
      <Popover.Trigger className="underline decoration-line underline-offset-4 hover:text-ink hover:decoration-ink tap:min-h-11">
        {plural(setAside, "record")} set aside
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content aria-label="Records set aside" align="end" sideOffset={8} className={`${menuClass} w-96 max-w-[calc(100vw-32px)]`}>
          <ul className="divide-y divide-line px-3">
            {groups.map((issues) => (
              <li key={issues[0].kind} className="py-2">
                <strong className="font-semibold">{issues.length} {ACTION[issues[0].action]}.</strong>{" "}
                <span className="text-muted">Example {issues[0].recordId}: {issues[0].reason}</span>
              </li>
            ))}
            <li className="py-2 text-muted">
              {formatNumber(ds.overlappingSessions)} sessions overlap another on the same charger. Shared time is counted once.
            </li>
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
