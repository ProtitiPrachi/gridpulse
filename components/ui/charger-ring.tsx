import type { ChargerState } from "@/lib/status";
import { pointAt, segmentPath } from "./ring-geometry";

/** How each state is drawn. Thickness and form differ too, so the ring also works in greyscale. */
const LOOK: Record<ChargerState, { inner: number; className: string }> = {
  ok: { inner: 0.78, className: "fill-healthy" },
  warning: { inner: 0.6, className: "fill-warning-fill stroke-warning" },
  critical: { inner: 0.56, className: "fill-critical" },
  down: { inner: 0.5, className: "fill-critical" },
};

interface ChargerRingProps {
  /** One entry per charger, C1 first. Drawn clockwise from 12 o'clock. */
  states: ChargerState[];
  size: number;
  /** Fades every other segment, so a row in the charger list can point at its own. */
  highlighted?: number | null;
  onHighlight?: (index: number | null) => void;
  /** The cross for a station with nothing working. The station page shows a number instead. */
  cross?: boolean;
}

/** The station symbol: one segment per charger, with a visible break where one has a problem. */
export function ChargerRing({ states, size, highlighted = null, onHighlight, cross = true }: ChargerRingProps) {
  const c = size / 2;
  const outer = c - 1;
  const gap = size > 100 ? 6 : size < 20 ? 2 : 2.5;
  const step = (2 * Math.PI) / states.length;
  const allDown = states.every((state) => state === "down");
  const arm = size * 0.11;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="block shrink-0 overflow-visible">
      <circle cx={c} cy={c} r={outer + 2} className="fill-surface" />
      {states.map((state, index) => {
        const { inner, className } = LOOK[state];
        const dot = pointAt(c, outer * (1 + inner) / 2, (index + 0.5) * step);
        return (
          <g
            key={index}
            className="transition-opacity duration-200"
            opacity={highlighted === null || highlighted === index ? 1 : 0.35}
            onPointerEnter={onHighlight && (() => onHighlight(index))}
            onPointerLeave={onHighlight && (() => onHighlight(null))}
          >
            <path d={segmentPath(c, outer * inner, outer, index * step, (index + 1) * step, gap)} className={className} />
            {state === "critical" && <circle cx={dot.x} cy={dot.y} r={size * 0.045} className="fill-surface" />}
          </g>
        );
      })}
      {cross && allDown && (
        <path
          d={`M${c - arm} ${c - arm}L${c + arm} ${c + arm}M${c + arm} ${c - arm}L${c - arm} ${c + arm}`}
          className="stroke-critical" strokeWidth={size * 0.07} strokeLinecap="round"
        />
      )}
    </svg>
  );
}
