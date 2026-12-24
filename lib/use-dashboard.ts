"use client";

import { createSerializer, parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";
import { useDataset } from "./data-context";
import { isDefault, resolveFilters, toDay } from "./filters";
import { rankStations } from "./status";
import type { Interval } from "./types";

const DAY = 86_400_000;

const params = {
  area: parseAsString,
  from: parseAsString,
  to: parseAsString,
  view: parseAsStringLiteral(["health", "demand"] as const).withDefault("health"),
  /** Station whose card is open on the map. In the URL so Back returns to the same place. */
  station: parseAsString,
  /** Heatmap slot that sizes the demand map. */
  weekday: parseAsInteger,
  block: parseAsInteger,
};

const withParams = createSerializer(params);

export interface Slot {
  weekday: number | null;
  block: number;
}

/** Everything the two pages share: the filters in the URL and the slice of data they select. */
export function useDashboard() {
  const ds = useDataset();
  const [query, setQuery] = useQueryStates(params);
  const { area, from, to } = query;

  const filters = useMemo(() => resolveFilters({ area, from, to }, ds), [area, from, to, ds]);
  const stations = useMemo(
    () => (filters.area ? ds.stations.filter((s) => s.area === filters.area) : ds.stations),
    [ds, filters.area],
  );
  const ranked = useMemo(() => rankStations(ds, stations), [ds, stations]);
  const slot = useMemo<Slot | null>(
    () => (query.block === null ? null : { weekday: query.weekday, block: query.block }),
    [query.weekday, query.block],
  );

  const setArea = useCallback((next: string | null) => setQuery({ area: next, station: null }), [setQuery]);
  const setRange = useCallback(
    (range: Interval | null) =>
      setQuery({ from: range && toDay(range.start), to: range && toDay(range.end - DAY) }),
    [setQuery],
  );
  const setView = useCallback((view: "health" | "demand") => setQuery({ view }), [setQuery]);
  const selectStation = useCallback((station: string | null) => setQuery({ station }), [setQuery]);
  const selectSlot = useCallback(
    (next: Slot | null) => setQuery({ weekday: next?.weekday ?? null, block: next?.block ?? null }),
    [setQuery],
  );
  const clearFilters = useCallback(() => setQuery({ area: null, from: null, to: null, station: null }), [setQuery]);

  /**
   * Adds the current filters to a path, so they survive moving between pages.
   * Built from the state, not the address bar, which catches up a moment later.
   */
  const href = useCallback((path: string) => withParams(path, query), [query]);

  return {
    ds, filters, stations, ranked, href,
    filtered: !isDefault(filters, ds),
    view: query.view, slot, selected: query.station,
    setArea, setRange, setView, selectStation, selectSlot, clearFilters,
  };
}
