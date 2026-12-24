import { Overview } from "@/components/overview/overview";
import { DataGate } from "@/components/states/data-gate";
import { OverviewSkeleton } from "@/components/states/overview-skeleton";

export default function OverviewPage() {
  return (
    <DataGate skeleton={<OverviewSkeleton />}>
      <Overview />
    </DataGate>
  );
}
