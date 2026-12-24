"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { focusMain, useDataState } from "@/lib/data-context";
import { formatDateTime } from "@/lib/format";
import { useDashboard } from "@/lib/use-dashboard";
import { AreaSelect } from "./area-select";
import { DataNotes } from "./data-notes";
import { DateRange } from "./date-range";
import { Logo } from "./logo";

export function Header() {
  const { state } = useDataState();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2 px-6 py-2">
        {state.status === "ready" ? <HeaderControls /> : <Logo />}
      </div>
    </header>
  );
}

function HeaderControls() {
  const { ds, filters, filtered, href, setArea, setRange, clearFilters } = useDashboard();
  const pathname = usePathname();
  const router = useRouter();
  const onStationPage = pathname.startsWith("/stations/");

  // A station belongs to one area, so choosing an area there means "show me that area".
  const chooseArea = (area: string | null) =>
    onStationPage ? router.push(href("/", { area, station: null })) : setArea(area);

  return (
    <>
      <Link href={href("/")} aria-label="GridPulse overview" className="rounded-sm"><Logo /></Link>
      <div className="flex items-center gap-2">
        <AreaSelect areas={ds.areas} value={filters.area} onChange={chooseArea} />
        <DateRange ds={ds} value={filters.range} onChange={setRange} />
        {filtered && (
          <button type="button" onClick={() => {
              clearFilters();
              focusMain();
            }}
            className="h-10 rounded-lg px-3 text-sm font-medium text-demand-5 hover:bg-ground tap:h-11">
            Clear filters
          </button>
        )}
      </div>
      <p className="ml-auto flex items-center gap-4 text-sm text-muted">
        <DataNotes ds={ds} />
        <span>Data as of {formatDateTime(ds.now)}</span>
      </p>
    </>
  );
}
