import { memo, type CSSProperties } from "react";
import { ChargerRing } from "@/components/ui/charger-ring";
import { TooltipCard } from "@/components/ui/tooltip-card";
import { useHighlight } from "@/lib/highlight-context";
import type { MapLabel, PlacedRing, Size } from "@/lib/map-layout";
import type { StationHealth } from "@/lib/status";
import { LEVEL_CLASS } from "@/components/ui/level-class";
import { markId } from "./mark-look";

/** Everything one station needs to be drawn. `step` is its demand colour, or null for a health ring. */
export interface Mark {
  health: StationHealth;
  place: PlacedRing;
  step: number | null;
  label: string;
  detail: string;
}

interface MapMarksProps {
  /** Most urgent first, which is also the tab order. */
  marks: Mark[];
  labels: MapLabel[];
  size: Size;
  selected: string | null;
  /** While the map moves, marks follow it exactly. Otherwise they slide to a new place. */
  moving: boolean;
  onSelect: (stationId: string) => void;
}

const BUTTON = 24;
/** A ring that has moved less than this still reads as being in its place. */
const LEADER_FROM = 8;

export function MapMarks({ marks, labels, size, selected, moving, onSelect }: MapMarksProps) {
  const { highlighted } = useHighlight();
  // Marks outside the frame are left out, or the keyboard would land on something nobody can see.
  const visible = marks.filter(({ place: { x, y, r } }) => x > -r && y > -r && x < size.width + r && y < size.height + r);
  const pointed = visible.find(({ health }) => health.station.id === highlighted && highlighted !== selected);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 font-sans">
      <Leaders marks={visible} />
      {labels.map((label) => <Label key={label.text} {...label} />)}
      {visible.map((mark, index) => (
        <MapMark key={mark.health.station.id} mark={mark} index={index} moving={moving}
          selected={mark.health.station.id === selected} onSelect={onSelect} />
      ))}
      {pointed && <Tooltip mark={pointed} size={size} />}
    </div>
  );
}

interface MapMarkProps {
  mark: Mark;
  index: number;
  moving: boolean;
  selected: boolean;
  onSelect: (stationId: string) => void;
}

function MapMark({ mark, index, moving, selected, onSelect }: MapMarkProps) {
  const { highlighted, setHighlighted } = useHighlight();
  const { health, place, step, label } = mark;
  const { id } = health.station;
  const side = Math.max(BUTTON, place.r * 2);
  const active = highlighted === id;
  return (
    // Three layers, because each one moves for its own reason: place, hover, entrance.
    <span
      data-moving={moving}
      className="absolute top-0 left-0 transition-[translate] duration-[250ms] ease-out data-[moving=true]:transition-none"
      style={{ translate: `${place.x - side / 2}px ${place.y - side / 2}px`, zIndex: active ? 2 : selected ? 1 : 0 }}
    >
      <button
        id={markId(id)} type="button" aria-label={label} aria-pressed={selected}
        data-active={active} data-dimmed={highlighted !== null && !active}
        onClick={() => onSelect(id)}
        onPointerEnter={() => setHighlighted(id)}
        onPointerLeave={() => setHighlighted(null)}
        // Only for the keyboard: after a mouse click the others would stay faded.
        onFocus={(event) => event.currentTarget.matches(":focus-visible") && setHighlighted(id)}
        onBlur={() => setHighlighted(null)}
        className="partner pointer-events-auto grid place-items-center rounded-full data-[active=true]:scale-125 aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2"
        style={{ width: side, height: side }}
      >
        <span className="rise relative" style={{ "--delay": `${150 + index * 15}ms` } as CSSProperties}>
          {step === null ? <HealthRing health={health} size={place.r * 2} /> : <DemandCircle size={place.r * 2} step={step} />}
        </span>
      </button>
    </span>
  );
}

/** Memoised because the map moves these every frame without changing how they look. */
const HealthRing = memo(function HealthRing({ health, size }: { health: StationHealth; size: number }) {
  return (
    <>
      {health.status === "critical" && <span className="halo" />}
      <span className="relative block"><ChargerRing states={health.chargers.map((c) => c.state)} size={size} /></span>
    </>
  );
});

function DemandCircle({ size, step }: { size: number; step: number }) {
  return (
    <span className={`morph block rounded-full border border-demand-4 ring-2 ring-surface ${LEVEL_CLASS[step]}`}
      style={{ width: size, height: size }} />
  );
}

/** A thin line from the edge of a ring that was pushed aside to where the station really is. */
function Leaders({ marks }: { marks: Mark[] }) {
  return (
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
      {marks.map(({ health, place: { x, y, r, homeX, homeY } }) => {
        const distance = Math.hypot(homeX - x, homeY - y);
        const edge = r + 2;
        if (distance < Math.max(LEADER_FROM, edge)) return null;
        const start = edge / distance;
        return (
          <g key={health.station.id} opacity={health.status === "healthy" ? 0.5 : 1}>
            <line x1={x + (homeX - x) * start} y1={y + (homeY - y) * start} x2={homeX} y2={homeY} className="stroke-muted" />
            <circle cx={homeX} cy={homeY} r={1.5} className="fill-muted" />
          </g>
        );
      })}
    </svg>
  );
}

/** Hidden from screen readers: every ring already says its own name, and the area is in the station list. */
function Label({ text, x, y, side, station }: MapLabel) {
  return (
    <span aria-hidden="true"
      className={`absolute top-0 left-0 whitespace-nowrap text-sm text-ink [text-shadow:0_0_3px_var(--color-surface),0_0_3px_var(--color-surface),0_0_3px_var(--color-surface)] ${station ? "font-semibold" : "font-medium"}`}
      style={{ transform: `translate(${x}px, ${y}px) translate(${side === "left" ? "-100%" : "0"}, -50%)` }}>
      {text}
    </span>
  );
}

const TOOLTIP_HALF = 128;
const TOOLTIP_ROOM = 72;

/** Above the ring, or below it near the top edge. */
function Tooltip({ mark, size }: { mark: Mark; size: Size }) {
  const { x, y, r } = mark.place;
  const below = y < TOOLTIP_ROOM;
  const left = Math.min(Math.max(x, TOOLTIP_HALF), size.width - TOOLTIP_HALF);
  return (
    <div aria-hidden="true" className="absolute top-0 left-0 z-10"
      style={{ transform: `translate(${left}px, ${below ? y + r * 1.25 + 8 : y - r * 1.25 - 8}px) translate(-50%, ${below ? "0" : "-100%"})` }}>
      <TooltipCard value={mark.health.station.name}>{mark.detail}</TooltipCard>
    </div>
  );
}
