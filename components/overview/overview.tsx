"use client";

import { useEffect, useState } from "react";
import { MAP_ID } from "@/components/map/mark-look";
import { StationMap } from "@/components/map/station-map";
import { WeekChart } from "@/components/charts/week-chart";
import { WhenChart } from "@/components/charts/when-chart";
import { WhereChart } from "@/components/charts/where-chart";
import { HighlightProvider } from "@/lib/highlight-context";
import { AttentionList } from "./attention-list";
import { Headline } from "./headline";

const INTRO_KEY = "gridpulse-intro-played";
/** The longest opening animation (the halo) ends 2.6s after the page appears. */
const INTRO_MS = 3000;

/** The page body. Reads top to bottom: what to do, where and why, then the week. */
export function Overview() {
  const intro = useIntro();
  return (
    <HighlightProvider>
      <div className={`mx-auto max-w-[1440px] px-6 pb-3 ${intro ? "intro" : ""}`}>
        <Headline />
        <div className="grid overflow-hidden rounded-panel border border-line bg-surface shadow-panel lg:h-[464px] lg:grid-cols-[minmax(0,1fr)_376px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <a href="#attention" className="skip-link">Skip the map</a>
          <div id={MAP_ID} className="relative h-[440px] scroll-mt-20 lg:h-full">
            <StationMap />
          </div>
          <AttentionList />
        </div>
        <div className="mt-4 grid rounded-panel border border-line bg-surface divide-line max-lg:divide-y lg:min-h-[276px] lg:grid-cols-3 lg:divide-x">
          <WeekChart />
          <WhenChart />
          <WhereChart />
        </div>
      </div>
    </HighlightProvider>
  );
}

/**
 * True for the first few seconds of a visit, so the opening sequence plays once. Session storage is
 * safe to read here: the server only ever renders the loading skeleton, never this component.
 */
function useIntro(): boolean {
  const [playing, setPlaying] = useState(() => sessionStorage.getItem(INTRO_KEY) === null);
  useEffect(() => {
    sessionStorage.setItem(INTRO_KEY, "yes");
    const timer = setTimeout(() => setPlaying(false), INTRO_MS);
    return () => clearTimeout(timer);
  }, []);
  return playing;
}
