import type { ReactNode } from "react";

/** A plain shape where content will be. Still on purpose: movement would only ask for attention. */
export function Block({ className, onPage = false }: { className: string; onPage?: boolean }) {
  return <div className={`rounded-sm ${onPage ? "bg-line" : "bg-ground"} ${className}`} />;
}

/** One announcement for screen readers. The shapes themselves say nothing, so they are hidden. */
export function SkeletonPage({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="mx-auto max-w-[1440px] px-6 pb-4">
      <span className="sr-only">Loading station data</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
