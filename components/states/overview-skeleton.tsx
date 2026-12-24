import { Block, SkeletonPage } from "./skeleton-parts";

const FIVE = [0, 1, 2, 3, 4];
const THREE = [0, 1, 2];

/** The overview's own panels and measurements (DESIGN.md section 2), so nothing jumps when the data lands. */
export function OverviewSkeleton() {
  return (
    <SkeletonPage>
      <div className="flex min-h-18 items-center"><Block onPage className="h-7 w-[480px] max-w-full" /></div>

      <div className="grid overflow-hidden rounded-panel border border-line bg-surface shadow-panel lg:h-[464px] lg:grid-cols-[1fr_376px] xl:grid-cols-[2fr_1fr]">
        <div className="h-[440px] bg-map-land lg:h-full" />
        <div className="border-line px-6 pt-5 pb-3 max-lg:border-t lg:border-l">
          <Block className="h-6 w-48" />
          {FIVE.map((row) => (
            <div key={row} className="flex h-[70px] items-center gap-4 border-line not-last:border-b">
              <div className="size-10 rounded-full bg-ground" />
              <div className="grid gap-2"><Block className="h-3 w-40" /><Block className="h-3 w-28" /></div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 grid divide-line rounded-panel border border-line bg-surface max-lg:divide-y lg:h-[276px] lg:grid-cols-3 lg:divide-x">
        {THREE.map((chart) => (
          <div key={chart} className="grid grid-rows-[auto_1fr] gap-4 px-4 pt-5 pb-4 xl:px-6">
            <Block className="h-6 w-48" />
            <Block className="min-h-44" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
