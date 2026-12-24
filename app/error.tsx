"use client";

import { MessagePanel, actionClass } from "@/components/states/message-panel";

/** Catches a crash while drawing a page. A failed download is handled earlier, by DataGate. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <MessagePanel alert title="This page could not be shown." detail="Something went wrong while drawing it. The data is not affected.">
      <button type="button" onClick={retry} className={actionClass}>Try again</button>
    </MessagePanel>
  );
}
