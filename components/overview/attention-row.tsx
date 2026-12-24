"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ChargerRing } from "@/components/ui/charger-ring";
import { formatElapsed, formatTaka } from "@/lib/format";
import { useHighlight } from "@/lib/highlight-context";
import type { StationHealth } from "@/lib/status";
import { useDashboard } from "@/lib/use-dashboard";

interface AttentionRowProps {
  health: StationHealth;
  /** Place in the list, which sets when the row arrives in the opening sequence. */
  index?: number;
  /** Smaller, for stations that can wait. */
  compact?: boolean;
}

/** One station: its ring, what is wrong, for how long, and what its chargers usually sell in a day. Hovering it also marks its ring on the map. */
export function AttentionRow({ health, index, compact = false }: AttentionRowProps) {
  const { href } = useDashboard();
  const { highlighted, setHighlighted } = useHighlight();
  const { station, shortReason, age, chargers, revenuePerDay } = health;
  const active = highlighted === station.id;
  const mark = () => setHighlighted(station.id);
  const unmark = () => setHighlighted(null);

  return (
    <li className={index === undefined ? "" : "rise-text"} style={{ "--delay": `${500 + (index ?? 0) * 60}ms` } as CSSProperties}>
      <Link href={href(`/stations/${station.id}`)}
        onPointerEnter={mark} onPointerLeave={unmark} onFocus={mark} onBlur={unmark}
        className={`-mx-3 grid grid-cols-[40px_1fr_auto] items-center gap-4 rounded-lg px-3 py-1 ${compact ? "min-h-14" : "min-h-[69px]"} ${active ? "bg-ground" : ""}`}>
        <span data-dimmed={highlighted !== null && !active} className={`partner justify-self-center ${active ? "scale-110" : ""}`}>
          <ChargerRing states={chargers.map((c) => c.state)} size={compact ? 32 : 40} />
        </span>
        <span>
          <span className="block font-semibold">{station.name}</span>
          <span className="block text-muted">{shortReason}</span>
        </span>
        <span className="text-right text-muted">
          {age !== null && <span className="block">{formatElapsed(age)}</span>}
          {revenuePerDay > 0 && <span className="block text-xs">{formatTaka(revenuePerDay)}</span>}
        </span>
      </Link>
    </li>
  );
}
