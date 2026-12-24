import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { overviewLink, type Place } from "@/lib/station";
import type { StationHealth } from "@/lib/status";
import { StatusMark } from "./status-mark";

interface StationHeaderProps {
  place: Place;
  /** Adds the filters in use to a path. */
  href: (path: string) => string;
}

export function StationHeader({ place, href }: StationHeaderProps) {
  const { health, previous, next } = place;
  const { id, name, area } = health.station;
  return (
    <div>
      <nav aria-label="Stations" className="flex min-h-12 items-center justify-between gap-4 pt-1">
        <Link href={overviewLink(href("/"), id)}
          className="flex h-11 items-center gap-2 rounded-sm font-medium text-demand-5 hover:text-ink">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to overview
        </Link>
        <div className="flex gap-2 lg:gap-6">
          {previous && <Step to={previous} direction="Previous" href={href} />}
          {next && <Step to={next} direction="Next" href={href} />}
        </div>
      </nav>
      <div className="grid min-h-22 content-center gap-1 py-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-2xl font-semibold">{name}</h1>
          <p className="text-lg text-muted">{area}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">
          <StatusMark status={health.status} />
          <p>{health.reason}</p>
        </div>
      </div>
    </div>
  );
}

/** Previous is the next more urgent station. On a tablet only the arrow shows; the name stays for screen readers. */
function Step({ to, direction, href }: { to: StationHealth; direction: "Previous" | "Next"; href: (path: string) => string }) {
  const back = direction === "Previous";
  return (
    <Link href={href(`/stations/${to.station.id}`)}
      className="flex h-11 items-center gap-2 rounded-lg text-ink hover:text-demand-5 max-lg:w-11 max-lg:justify-center max-lg:border max-lg:border-line max-lg:bg-surface">
      {back && <ChevronLeft size={16} aria-hidden="true" />}
      <span className="max-lg:sr-only"><span className="text-muted">{direction}</span> {to.station.name}</span>
      {!back && <ChevronRight size={16} aria-hidden="true" />}
    </Link>
  );
}
