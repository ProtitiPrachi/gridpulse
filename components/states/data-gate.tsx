"use client";

import type { ReactNode } from "react";
import { useDataState } from "@/lib/data-context";
import { MessagePanel, actionClass } from "./message-panel";

/** Shows its children only once the data is there, so they never have to ask. */
export function DataGate({ skeleton, children }: { skeleton: ReactNode; children: ReactNode }) {
  const { state, retry } = useDataState();
  if (state.status === "loading") return skeleton;
  if (state.status === "error") {
    return (
      <MessagePanel alert title="The station data did not load." detail={state.message}>
        <button type="button" onClick={retry} className={actionClass}>Try again</button>
      </MessagePanel>
    );
  }
  return children;
}
