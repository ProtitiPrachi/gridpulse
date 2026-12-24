"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface Highlight {
  /** Station under the pointer or keyboard focus, in the list or on the map. */
  highlighted: string | null;
  setHighlighted: (stationId: string | null) => void;
}

const HighlightContext = createContext<Highlight | null>(null);

/** Links a row in the list with its ring on the map: hovering either one marks both. */
export function HighlightProvider({ children }: { children: ReactNode }) {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const value = useMemo(() => ({ highlighted, setHighlighted }), [highlighted]);
  return <HighlightContext value={value}>{children}</HighlightContext>;
}

export function useHighlight(): Highlight {
  const value = useContext(HighlightContext);
  if (!value) throw new Error("useHighlight needs a HighlightProvider above it.");
  return value;
}
