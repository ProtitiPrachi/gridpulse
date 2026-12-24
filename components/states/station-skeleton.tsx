import { Block, SkeletonPage } from "./skeleton-parts";

const FOUR = [0, 1, 2, 3];
const panel = "mt-4 grid rounded-panel border border-line bg-surface p-6 lg:grid-cols-3";

/** The station page's own panels (DESIGN.md section 8), so nothing jumps when the data lands. */
export function StationSkeleton() {
  return (
    <SkeletonPage>
      <div className="flex h-12 items-center justify-between">
        <Block onPage className="h-4 w-36" /><Block onPage className="h-4 w-56" />
      </div>
      <div className="grid min-h-22 content-center gap-3">
        <Block onPage className="h-7 w-72" /><Block onPage className="h-4 w-[480px] max-w-full" />
      </div>
      <div className={panel}>
        <div className="mx-auto size-56 self-center rounded-full border-[24px] border-ground" />
        <div className="grid content-center gap-6 max-lg:mt-6 lg:col-span-2 lg:pl-6">
          {FOUR.map((row) => <Block key={row} className="h-6" />)}
        </div>
      </div>
      <div className={`${panel} gap-6 lg:min-h-80`}>
        <Block className="min-h-60 lg:col-span-2" /><Block className="min-h-60" />
      </div>
    </SkeletonPage>
  );
}
