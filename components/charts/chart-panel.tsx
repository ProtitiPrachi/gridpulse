import type { ReactNode } from "react";

interface ChartPanelProps {
  /** The finding in one sentence, not the name of the chart. */
  title: ReactNode;
  children: ReactNode;
}

/** One chart in its own card. */
export function ChartPanel({ title, children }: ChartPanelProps) {
  return (
    <section className="rise flex min-w-0 flex-col rounded-panel border border-line bg-surface px-6 pb-5 pt-5 shadow-panel lg:max-xl:px-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** The one small line under a title: the measure on the left, a key on the right if it needs one. */
export function ChartCaption({ children, chartKey }: { children: ReactNode; chartKey?: ReactNode }) {
  return (
    <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 text-xs text-muted">
      <p>{children}</p>
      {chartKey}
    </div>
  );
}
