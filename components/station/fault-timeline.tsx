"use client";

import { useMemo } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { chargerLabel, formatDateTime, formatFault } from "@/lib/format";
import { duringRange, faultHistory, recordNotes, severityWords, type FaultEntry } from "@/lib/station";
import type { Station } from "@/lib/types";
import { useDashboard } from "@/lib/use-dashboard";
import { FaultMark } from "./fault-mark";

/** Every fault as reported, assigned, fixed. On a desktop it scrolls inside the height of the trend beside it. */
export function FaultTimeline({ station }: { station: Station }) {
  const { ds, filters, filtered, clearFilters } = useDashboard();
  const entries = useMemo(() => faultHistory(ds, station.id, filters.range), [ds, station, filters.range]);
  const notes = useMemo(() => recordNotes(ds.issues, station.id), [ds, station]);

  return (
    <section aria-labelledby="faults-title" className="relative border-line max-lg:border-t lg:border-l">
      <div className="flex flex-col p-6 lg:absolute lg:inset-0 lg:pr-2">
        <h2 id="faults-title" className="pb-3 text-lg font-semibold">Faults and repairs</h2>
        {entries.length === 0 ? (
          <EmptyNote message={`No faults ${duringRange(filters.range)}.`} onClear={filtered ? clearFilters : undefined} />
        ) : (
          // Focusable, so the list can be scrolled from the keyboard. It fades at the bottom to show there is more.
          <ol tabIndex={0} aria-labelledby="faults-title" className="min-h-0 rounded-sm lg:overflow-y-auto lg:pr-4 lg:pb-8 lg:[mask-image:linear-gradient(to_bottom,black_calc(100%-32px),transparent)]">
            {entries.map((entry) => (
              <Entry key={entry.fault.id} entry={entry} note={notes.get(entry.fault.id)?.[0].reason} />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function Entry({ entry, note }: { entry: FaultEntry; note?: string }) {
  const { fault, openNow, outsideRange } = entry;
  // What an open fault is still waiting for stands out. On a fixed one it is history.
  const missing = openNow ? "font-semibold text-ink" : "";
  return (
    <li className="grid grid-cols-[14px_1fr] gap-x-3 border-line py-3 not-last:border-b first:pt-0">
      <span className="pt-0.5"><FaultMark severity={fault.severity} /></span>
      <div>
        <p>
          <span className="font-semibold">{formatFault(fault.code)}, {chargerLabel(fault.chargerId)}</span>{" "}
          <span className="text-muted">{severityWords(fault)}</span>
        </p>
        {outsideRange && (
          <p><span className="rounded-sm bg-ground px-2 py-0.5 text-xs font-medium">
            Open now, reported after these dates
          </span></p>
        )}
        <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 text-muted">
          <Step name="Reported" at={fault.reportedAt} />
          <Step name={fault.ticket ? `Assigned to ${fault.ticket.technician}` : "Not assigned"} at={fault.ticket?.createdAt} className={fault.ticket ? "" : missing} />
          <Step name={fault.resolvedAt === null ? "Still open" : "Fixed"} at={fault.resolvedAt ?? undefined} className={missing} />
        </dl>
        {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      </div>
    </li>
  );
}

/** A step that has not happened has a name but no time. */
function Step({ name, at, className }: { name: string; at?: number; className?: string }) {
  return (
    <>
      <dt className={className}>{name}</dt>
      <dd className="text-right">{at !== undefined && formatDateTime(at)}</dd>
    </>
  );
}
