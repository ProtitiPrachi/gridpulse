"use client";

import Link from "next/link";
import { headline } from "@/lib/headline";
import { useDashboard } from "@/lib/use-dashboard";

/** The answer to "what do I do first?", with the first station linked to its page. */
export function Headline() {
  const { ranked, filters, href } = useDashboard();
  const { lead, detail } = headline(ranked, filters.area);
  const first = ranked[0]?.station;
  const [before, after] = first ? detail.split(first.name) : [detail];

  return (
    <div className="flex min-h-[71px] items-center py-3">
      <h1 className="rise-text text-2xl">
        <strong className="font-semibold">{lead}</strong>{" "}
        {before}
        {first && after !== undefined && (
          <>
            <Link href={href(`/stations/${first.id}`)}
              className="rounded-sm text-demand-5 underline decoration-1 underline-offset-4 hover:decoration-2">
              {first.name}
            </Link>
            {after}
          </>
        )}
      </h1>
    </div>
  );
}
