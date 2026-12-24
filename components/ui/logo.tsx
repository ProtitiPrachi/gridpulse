import { ChargerRing } from "./charger-ring";

/** The product's mark is the station symbol itself. */
export function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-semibold text-ink">
      <ChargerRing states={["ok", "ok", "critical", "ok"]} size={24} />
      <span className="max-lg:sr-only">GridPulse</span>
    </span>
  );
}
