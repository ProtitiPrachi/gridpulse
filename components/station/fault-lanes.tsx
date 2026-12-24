import { TooltipCard } from "@/components/ui/tooltip-card";
import { SEVERITY_RANK } from "@/lib/definitions";
import { chargerLabel, formatDateTime, formatFault } from "@/lib/format";
import { severityWords } from "@/lib/station";
import type { Fault, Interval } from "@/lib/types";
import { BAND_CLASS, FaultMark } from "./fault-mark";

interface FaultLanesProps {
  faults: Fault[];
  range: Interval;
  now: number;
  /** Space the chart keeps on each side of its plot, so a mark sits exactly under its day. */
  left: number;
  right: number;
}

/**
 * One line per charger under the trend: a mark where a fault was reported, a band until it was fixed.
 * Hidden from screen readers, because the timeline beside it lists the same faults in words.
 */
export function FaultLanes({ faults, range, now, left, right }: FaultLanesProps) {
  const chargers = [...new Set(faults.map((f) => f.chargerId))].sort();
  // The worst is drawn last, so nothing covers it.
  const worstLast = faults.toSorted((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
  return (
    <div aria-hidden="true" className="mt-1">
      {chargers.map((id) => (
        <div key={id} className="flex h-4 items-center" style={{ paddingRight: right }}>
          <span className="shrink-0 text-xs text-muted" style={{ width: left }}>{chargerLabel(id)}</span>
          <Lane faults={worstLast.filter((f) => f.chargerId === id)} range={range} now={now} />
        </div>
      ))}
    </div>
  );
}

function Lane({ faults, range, now }: Pick<FaultLanesProps, "faults" | "range" | "now">) {
  /** Where a time falls in the range, 0 to 100. */
  const position = (time: number) => {
    const inside = Math.min(Math.max(time, range.start), range.end);
    return (100 * (inside - range.start)) / (range.end - range.start);
  };
  return (
    <div className="relative h-full flex-1">
      <span className="absolute inset-x-0 top-1.5 h-1 rounded-sm bg-ground" />
      {/* Each tint lies on white, so overlapping bands do not mix into a colour that means nothing. */}
      {faults.map((f) => {
        const from = position(f.reportedAt);
        return (
          <span key={f.id} className="absolute top-1 h-2 overflow-hidden rounded-sm bg-surface"
            style={{ left: `${from}%`, width: `${position(f.resolvedAt ?? now) - from}%` }}>
            <span className={`block h-full ${BAND_CLASS[f.severity]}`} />
          </span>
        );
      })}
      {faults.filter((f) => f.reportedAt >= range.start).map((f) => {
        const from = position(f.reportedAt);
        return (
          <span key={f.id} className="group absolute top-0 -translate-x-1/2 p-px hover:z-10" style={{ left: `${from}%` }}>
            <FaultMark severity={f.severity} />
            <span className={`absolute bottom-full hidden pb-1 group-hover:block ${from > 50 ? "right-0" : "left-0"}`}>
              <TooltipCard value={formatFault(f.code)}>
                {chargerLabel(f.chargerId)}, {severityWords(f)}, reported {formatDateTime(f.reportedAt)}
              </TooltipCard>
            </span>
          </span>
        );
      })}
    </div>
  );
}
