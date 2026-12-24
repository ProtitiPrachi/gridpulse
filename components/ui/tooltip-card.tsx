import type { ReactNode } from "react";

/** The dark label used by every chart tooltip. The chart decides where it goes. */
export function TooltipCard({ value, children }: { value: string; children?: ReactNode }) {
  return (
    <div className="pointer-events-none w-max max-w-64 rounded-md bg-ink px-3 py-2 text-xs text-surface shadow-lg">
      <strong className="block text-sm font-semibold">{value}</strong>
      {children}
    </div>
  );
}
