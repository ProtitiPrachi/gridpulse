import { ArrowDown, ArrowUp, ArrowUpDown, CreditCard, Smartphone, Wallet } from "lucide-react";
import { chargerLabel, formatDay, formatTakaExact, formatTime } from "@/lib/format";
import { minutesOf, type Sort, type SortKey } from "@/lib/station";
import type { Session } from "@/lib/types";

/** Payment is the least useful column, so it is the one a tablet leaves out. */
const COLUMNS: { key: SortKey; name: string; className: string }[] = [
  { key: "start", name: "Start", className: "w-[30%] pl-4 text-left" },
  { key: "charger", name: "Charger", className: "text-left" },
  { key: "minutes", name: "Minutes", className: "w-1/5 text-left" },
  { key: "kwh", name: "Energy, kWh", className: "text-right" },
  { key: "revenue", name: "Revenue", className: "text-right" },
  { key: "payment", name: "Payment", className: "pl-8 text-left max-lg:hidden" },
];

const PAYMENT_ICON: Record<string, typeof Wallet> = { Card: CreditCard, "App wallet": Wallet };

interface SessionTableProps {
  sessions: Session[];
  sort: Sort;
  onSort: (key: SortKey) => void;
  /** What was odd about a record, by session id. */
  notes: Map<string, { tag: string; reason: string }[]>;
}

export function SessionTable({ sessions, sort, onSort, notes }: SessionTableProps) {
  const longest = Math.max(1, ...sessions.map(minutesOf));
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <caption className="sr-only">Charging sessions. Press a column heading to sort.</caption>
      <thead>
        <tr className="bg-ground *:first:rounded-l-lg *:last:rounded-r-lg">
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
        {sessions.map((s) => {
          const PaymentIcon = PAYMENT_ICON[s.payment] ?? Smartphone;
          return (
            <tr key={s.id} className="group *:h-14 *:border-b *:border-line *:first:pl-4 hover:*:bg-demand-0 max-lg:*:nth-5:pr-3">
              <td>
                <span className="mr-2 inline-block w-12 text-muted">{formatDay(s.start)}</span>
                <span className="font-semibold">{formatTime(s.start)}</span>
                {notes.get(s.id)?.map(({ tag, reason }) => (
                  <span key={tag} title={reason} className="ml-3 rounded-sm bg-demand-0 px-2 py-0.5 text-xs font-medium group-hover:bg-surface">{tag}</span>
                ))}
              </td>
              <td><span className="rounded-md border border-line bg-surface px-2 py-1 text-xs font-semibold">{chargerLabel(s.chargerId)}</span></td>
              <td>
                {/* The bar compares the rows on screen; the number is the value. */}
                <span className="flex items-center gap-3">
                  <span className="w-7 text-right">{minutesOf(s)}</span>
                  <span aria-hidden="true" className="h-1.5 flex-1 rounded-sm bg-ground">
                    <span className="block h-full rounded-sm bg-demand-3" style={{ width: `${(minutesOf(s) / longest) * 100}%` }} />
                  </span>
                </span>
              </td>
              <td className="text-right text-muted">{s.kwh.toFixed(1)}</td>
              <td className="text-right font-semibold">{formatTakaExact(s.revenue)}</td>
              <td className="pl-8 max-lg:hidden">
                <span className="inline-flex items-center gap-2"><PaymentIcon size={16} aria-hidden="true" className="text-muted" />{s.payment}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
