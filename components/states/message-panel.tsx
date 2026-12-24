import type { ReactNode } from "react";

/** The one look for the button that gets people out of a dead end. Works on buttons and links. */
export const actionClass =
  "inline-flex h-11 items-center rounded-lg bg-demand-5 px-4 text-sm font-semibold text-surface hover:bg-ink";

interface MessagePanelProps {
  title: string;
  /** Why it happened, or what to do about it. */
  detail?: string;
  /** Read out as soon as it appears, for something that went wrong. */
  alert?: boolean;
  /** The way out: a button or a link. */
  children: ReactNode;
}

/** Takes the place of the page when there is nothing to show: a failed load, or a wrong address. */
export function MessagePanel({ title, detail, alert = false, children }: MessagePanelProps) {
  return (
    <div className="mx-auto max-w-[1440px] p-6">
      <section
        role={alert ? "alert" : undefined}
        className="grid min-h-[464px] place-content-center justify-items-start gap-2 rounded-panel border border-line bg-surface p-6 shadow-panel"
      >
        <h1 className="text-2xl font-semibold">{title}</h1>
        {detail && <p className="max-w-lg text-sm text-muted">{detail}</p>}
        <div className="mt-4">{children}</div>
      </section>
    </div>
  );
}
