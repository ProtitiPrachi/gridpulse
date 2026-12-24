"use client";

import { createSerializer, parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";
import { useDataset } from "./data-context";
import type { Slot } from "./demand";
import { isDefault, resolveFilters, resolveSlot, toDay } from "./filters";
import { rankStations } from "./status";
import { sessionsIn } from "./usage";
import { DAY } from "./time";
import type { Interval } from "./types";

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

/** For changes a person would expect the Back button to undo. */
const UNDOABLE = { history: "push" } as const;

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
  const slot = useMemo(
    () => resolveSlot(query.weekday, query.block, filters.range),
    [query.weekday, query.block, filters.range],
  );

  const setArea = useCallback((next: string | null) => setQuery({ area: next, station: null }, UNDOABLE), [setQuery]);
  const setRange = useCallback(
    (range: Interval | null) =>
      setQuery({ from: range && toDay(range.start), to: range && toDay(range.end - DAY) }, UNDOABLE),
    [setQuery],
  );
  const setView = useCallback((view: "health" | "demand") => setQuery({ view }, UNDOABLE), [setQuery]);
  const selectStation = useCallback((station: string | null) => setQuery({ station }), [setQuery]);
  // Closes the open station too, so the map moves back out to show the hours everywhere.
  const selectSlot = useCallback(
    (next: Slot | null) => setQuery({ weekday: next?.weekday ?? null, block: next?.block ?? null, station: null }, UNDOABLE),
    [setQuery],
  );
  const clearFilters = useCallback(() => setQuery({ area: null, from: null, to: null, station: null, weekday: null, block: null }, UNDOABLE), [setQuery]);

  /**
   * Adds the current filters to a path, so they survive moving between pages. `changes` replaces some of them.
   * Built from the state, not the address bar, which catches up a moment later.
   */
  const href = useCallback((path: string, changes: Partial<typeof query> = {}) => withParams(path, { ...query, ...changes }), [query]);

  return {
    ds, filters, stations, ranked, href,
    filtered: !isDefault(filters, ds),
    view: query.view, slot, selected: query.station,
    setArea, setRange, setView, selectStation, selectSlot, clearFilters,
  };
}

/** False when the filters leave nothing to draw. Apart from useDashboard, because only the charts need it. */
export function useHasSessions(): boolean {
  const { ds, stations, filters } = useDashboard();
  return useMemo(
    () => sessionsIn(ds, stations.map((s) => s.id), filters.range).length > 0,
    [ds, stations, filters.range],
  );
}
