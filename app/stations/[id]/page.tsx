import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import { DataGate } from "@/components/states/data-gate";
import { StationSkeleton } from "@/components/states/station-skeleton";
import { StationView } from "@/components/station/station-view";
import { parseExport } from "@/lib/schema";

interface StationPageProps {
  params: Promise<{ id: string }>;
}

/** Only for page titles, and read once. The page itself uses the browser's own copy of the data. */
const stations = readFile(join(process.cwd(), "public", "data", "gridpulse-data.json"), "utf8")
  .then((file) => parseExport(JSON.parse(file)).stations);

/** Builds the station pages ahead of time, so the server does not read the export on each visit. */
export async function generateStaticParams() {
  return (await stations).map((s) => ({ id: s.station_id }));
}

export async function generateMetadata({ params }: StationPageProps): Promise<Metadata> {
  const { id } = await params;
  const station = (await stations).find((s) => s.station_id === id);
  return { title: station?.name ?? `No station called ${id}` };
}

export default async function StationPage({ params }: StationPageProps) {
  const { id } = await params;
  return (
    <DataGate skeleton={<StationSkeleton />}>
      <StationView id={id} />
    </DataGate>
  );
}
