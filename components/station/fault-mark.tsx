import type { Severity } from "@/lib/types";

/**
 * The same forms as the charger ring: a critical fault is red with a white dot, a high one amber with
 * an outline, a lesser one a small hollow circle. Size and form differ, so it also works in greyscale.
 */
export function FaultMark({ severity }: { severity: Severity }) {
  return (
    <svg width={14} height={14} viewBox="0 0 14 14" aria-hidden="true" className="block shrink-0">
      {severity === "critical" && (
        <><circle cx={7} cy={7} r={6} className="fill-critical" /><circle cx={7} cy={7} r={2} className="fill-surface" /></>
      )}
      {severity === "high" && <circle cx={7} cy={7} r={5.5} className="fill-warning-fill stroke-warning" />}
      {(severity === "medium" || severity === "low") && (
        <circle cx={7} cy={7} r={4} strokeWidth={2} className="fill-surface stroke-healthy" />
      )}
    </svg>
  );
}

/** The light band from the report to the fix. */
export const BAND_CLASS: Record<Severity, string> = {
  critical: "bg-critical/25",
  high: "bg-warning-fill/40",
  medium: "bg-line",
  low: "bg-line",
};
