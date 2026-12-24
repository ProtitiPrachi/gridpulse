import Link from "next/link";
import { MessagePanel, actionClass } from "@/components/states/message-panel";
import type { Station } from "@/lib/types";

interface UnknownStationProps {
  id: string;
  stations: Station[];
  backHref: string;
}

export function UnknownStation({ id, stations, backHref }: UnknownStationProps) {
  const ids = stations.map((s) => s.id).sort();
  return (
    <MessagePanel title={`No station called ${id}.`} detail={`Station numbers run from ${ids[0]} to ${ids.at(-1)}.`}>
      <Link href={backHref} className={actionClass}>Back to overview</Link>
    </MessagePanel>
  );
}
