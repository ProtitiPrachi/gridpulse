"use client";

import { useMemo, useState } from "react";
import { EmptyNote } from "@/components/states/empty-note";
import { formatRange, formatTakaExact, plural } from "@/lib/format";
import { totals } from "@/lib/metrics";
import { duringRange, recordNotes, sortSessions, type Sort, type SortKey } from "@/lib/station";
import type { Station } from "@/lib/types";
import { sessionsIn } from "@/lib/usage";
import { useDashboard } from "@/lib/use-dashboard";
import { SessionTable } from "./session-table";

const PAGE = 10;

export function SessionsPanel({ station }: { station: Station }) {
  const { ds, filters, filtered, clearFilters } = useDashboard();
  const { range } = filters;
  const [sort, setSort] = useState<Sort>({ key: "start", descending: true });
  const [shown, setShown] = useState(PAGE);

  const sessions = useMemo(() => sessionsIn(ds, [station.id], range), [ds, station, range]);
  const sorted = useMemo(() => sortSessions(sessions, sort), [sessions, sort]);
  const notes = useMemo(() => recordNotes(ds.issues, station.id), [ds, station]);
  const { revenue } = useMemo(() => totals(ds, [station], range), [ds, station, range]);

  // A new column starts from its largest value; pressing it again turns it round.
  const sortBy = (key: SortKey) =>
    setSort((now) => ({ key, descending: now.key === key ? !now.descending : true }));

  return (
    <section aria-labelledby="sessions-title" className="rounded-panel border border-line bg-surface p-6 shadow-panel">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 pb-3">
        <h2 id="sessions-title" className="text-lg font-semibold">Recent sessions</h2>
        {sessions.length > 0 && (
          <p className="text-muted">
            <strong className="text-lg font-semibold text-ink">{formatTakaExact(revenue)}</strong>{" "}
            from {plural(sessions.length, "session")}, {formatRange(range)}
          </p>
        )}
      </div>
      {sessions.length === 0 ? (
        <EmptyNote message={`No sessions ${duringRange(range)}.`} onClear={filtered ? clearFilters : undefined} />
      ) : (
        <SessionTable sessions={sorted.slice(0, shown)} sort={sort} onSort={sortBy} notes={notes} />
      )}
      {shown < sorted.length && (
        <button type="button" onClick={() => setShown(shown + PAGE)}
          className="mt-4 h-11 rounded-lg border border-line px-4 font-medium hover:border-healthy">
          Show more
        </button>
      )}
    </section>
  );
}
