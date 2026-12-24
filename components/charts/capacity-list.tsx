"use client";

import { Popover } from "radix-ui";
import { menuClass } from "@/components/ui/control-styles";
import { formatNumber, formatPercent, plural } from "@/lib/format";
import type { CapacityRow } from "@/lib/overview";

interface CapacityListProps {
  rows: CapacityRow[];
  kind: "area" | "station";
  /** Stations left out because nothing there works. */
  silent: number;
}

/** The full list behind the three bars, with the exact hours. */
export function CapacityList({ rows, kind, silent }: CapacityListProps) {
  return (
    <Popover.Root>
      <Popover.Trigger className="mt-auto self-start rounded-sm pt-2 text-demand-5 underline decoration-1 underline-offset-4 hover:decoration-2 tap:min-h-11 pointer-coarse:min-h-11">
        All {kind}s
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="top" align="start" sideOffset={8} collisionPadding={16} aria-label={`Spare capacity in all ${kind}s`}
          className={`${menuClass} w-96 max-w-[calc(100vw-32px)]`}>
          <div className="max-h-[70vh] overflow-y-auto px-3 py-2">
            <table className="w-full">
              <thead className="text-xs text-muted">
                <tr>
                  <th scope="col" className="py-1 text-left font-normal capitalize">{kind}</th>
                  <th scope="col" className="py-1 text-right font-normal">Unused</th>
                  <th scope="col" className="py-1 text-right font-normal">Unused hours a day</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-t border-line">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" className="py-2 text-left font-medium">{row.name}</th>
                    <td className="py-2 text-right">{formatPercent(1 - row.utilization, 1)}</td>
                    <td className="py-2 text-right">{formatNumber(row.idleHoursPerDay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {silent > 0 && (
              <p className="border-t border-line py-2 text-xs text-muted">
                {plural(silent, "station")} that stopped selling left out: broken, not spare.
              </p>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
