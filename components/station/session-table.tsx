import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { chargerLabel, formatDateTime, formatTakaExact } from "@/lib/format";
import { minutesOf, type Sort, type SortKey } from "@/lib/station";
import type { Session } from "@/lib/types";

/** Payment is the least useful column, so it is the one a tablet leaves out. */
const COLUMNS: { key: SortKey; name: string; className: string }[] = [
  { key: "start", name: "Start", className: "w-1/3 pl-3 text-left" },
  { key: "charger", name: "Charger", className: "text-left" },
  { key: "minutes", name: "Minutes", className: "text-right" },
  { key: "kwh", name: "Energy, kWh", className: "text-right" },
  { key: "revenue", name: "Revenue", className: "text-right" },
  { key: "payment", name: "Payment", className: "pl-8 text-left max-lg:hidden" },
];

interface SessionTableProps {
  sessions: Session[];
  sort: Sort;
  onSort: (key: SortKey) => void;
  /** What was odd about a record, by session id. */
  notes: Map<string, { tag: string; reason: string }[]>;
}

export function SessionTable({ sessions, sort, onSort, notes }: SessionTableProps) {
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">Charging sessions. Press a column heading to sort.</caption>
      <thead>
        <tr className="border-b border-line">
          {COLUMNS.map(({ key, name, className }) => {
            const active = sort.key === key;
            const Icon = !active ? ArrowUpDown : sort.descending ? ArrowDown : ArrowUp;
            return (
              <th key={key} scope="col" className={className}
                aria-sort={!active ? undefined : sort.descending ? "descending" : "ascending"}>
                <button type="button" onClick={() => onSort(key)}
                  className={`inline-flex h-11 items-center gap-1 rounded-sm hover:text-ink ${active ? "font-semibold" : "font-medium text-muted"}`}>
                  {name}
                  <Icon size={14} aria-hidden="true" />
                </button>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {sessions.map((s) => (
          <tr key={s.id} className="h-10 even:bg-ground *:first:rounded-l-md *:first:pl-3 *:last:rounded-r-md max-lg:*:nth-5:rounded-r-md max-lg:*:nth-5:pr-3">
            <td>
              {formatDateTime(s.start)}
              {notes.get(s.id)?.map(({ tag, reason }) => (
                <span key={tag} title={reason} className="ml-3 rounded-sm bg-demand-0 px-2 py-0.5 text-xs font-medium">{tag}</span>
              ))}
            </td>
            <td>{chargerLabel(s.chargerId)}</td>
            <td className="text-right">{minutesOf(s)}</td>
            <td className="text-right">{s.kwh.toFixed(1)}</td>
            <td className="text-right">{formatTakaExact(s.revenue)}</td>
            <td className="pl-8 max-lg:hidden">{s.payment}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
