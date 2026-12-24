import { CircleCheck, OctagonAlert, TriangleAlert } from "lucide-react";
import type { Status } from "@/lib/status";

/** Shape, word and colour together, so the status never depends on colour alone. */
const LOOK = {
  critical: { Icon: OctagonAlert, word: "Critical", text: "text-critical", icon: "text-critical" },
  warning: { Icon: TriangleAlert, word: "Warning", text: "text-warning", icon: "text-warning" },
  healthy: { Icon: CircleCheck, word: "Healthy", text: "text-ink", icon: "text-healthy" },
} as const;

export function StatusMark({ status }: { status: Status }) {
  const { Icon, word, text, icon } = LOOK[status];
  return (
    <span className={`inline-flex items-center gap-2 font-semibold ${text}`}>
      <Icon size={20} aria-hidden="true" className={icon} />
      {word}
    </span>
  );
}
