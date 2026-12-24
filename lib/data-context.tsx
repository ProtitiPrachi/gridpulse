"use client";

import { useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { cleanExport } from "./clean";
import { parseExport } from "./schema";
import { HOUR } from "./time";
import type { Dataset } from "./types";

export type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; dataset: Dataset };

const DataContext = createContext<{ state: LoadState; retry: () => void } | null>(null);

async function loadDataset(signal: AbortSignal): Promise<Dataset> {
  const response = await fetch("/data/gridpulse-data.json", { signal });
  if (!response.ok) throw new Error(`The server answered with status ${response.status}.`);
  return cleanExport(parseExport(await response.json()));
}

/** For a button that disappears when pressed: without this, keyboard users are sent back to the top of the page. */
export const focusMain = () => document.getElementById("main")?.focus({ preventScroll: true });

/** Loads the export once, above the pages, so moving between them never fetches it again. */
export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadDataset(controller.signal)
      .then((dataset) => setState({ status: "ready", dataset }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: error instanceof Error ? error.message : "Unknown error." });
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    focusMain();
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return <DataContext value={{ state, retry }}>{children}</DataContext>;
}

/** The network with nothing recorded. Each charger keeps one recent start, so none of them counts as silent. */
function withoutActivity(ds: Dataset): Dataset {
  const stations = ds.stations.map((station) => ({
    ...station,
    chargers: station.chargers.map((charger) => ({ ...charger, starts: [ds.now - HOUR], busy: [] })),
  }));
  return { ...ds, stations, stationById: new Map(stations.map((s) => [s.id, s])), sessions: [], faults: [] };
}

const noSubscription = () => () => {};

/** False on the server and for the first render in the browser, so both draw the same thing. */
const useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);

/** Leaves the demo state, so "Try again" there works as it does after a real error. */
function leaveDemo() {
  const url = new URL(window.location.href);
  url.searchParams.delete("demo");
  window.history.replaceState(null, "", url);
  focusMain();
}

/** The load state, or the one a reviewer asks for with ?demo=loading, ?demo=empty or ?demo=error. */
export function useDataState() {
  const value = useContext(DataContext);
  if (!value) throw new Error("useDataState needs a DataProvider above it.");
  const demo = useSearchParams().get("demo");
  const { state, retry } = value;
  const hydrated = useHydrated();
  const shown = useMemo<LoadState>(() => {
    if (demo === "loading" || !hydrated) return { status: "loading" };
    if (demo === "error") return { status: "error", message: "This is the demo error state." };
    if (demo === "empty" && state.status === "ready") {
      return { status: "ready", dataset: withoutActivity(state.dataset) };
    }
    return state;
  }, [demo, hydrated, state]);
  return { state: shown, retry: demo === "error" ? leaveDemo : retry };
}

/** The loaded data. Only call it inside DataGate, which waits for it. */
export function useDataset(): Dataset {
  const { state } = useDataState();
  if (state.status !== "ready") throw new Error("useDataset needs loaded data.");
  return state.dataset;
}
