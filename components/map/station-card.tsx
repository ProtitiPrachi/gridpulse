import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef } from "react";

interface StationCardProps {
  name: string;
  detail: string;
  href: string;
  /** True when someone just picked the station, false when the page opened with it already picked. */
  takeFocus: boolean;
  onClose: () => void;
}

export function StationCard({ name, detail, href, takeFocus, onClose }: StationCardProps) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (takeFocus) link.current?.focus({ preventScroll: true });
  }, [takeFocus]);

  // On the document, so Escape also works before anything on the map has focus. A menu that closes on the
  // same key press marks the event as handled, and then the card stays.
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented) onClose();
  });
  useEffect(() => {
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);

  return (
    <section aria-label={name} className="card-rise relative w-72 rounded-lg bg-surface p-4 shadow-lg max-lg:w-full">
      <h3 className="pr-8 text-sm font-semibold">{name}</h3>
      <button type="button" aria-label="Close" onClick={onClose}
        className="absolute top-2 right-2 grid size-8 place-items-center rounded-md text-muted hover:bg-ground hover:text-ink max-lg:top-0 max-lg:right-0 max-lg:size-11">
        <X size={16} aria-hidden="true" />
      </button>
      <p className="mt-1 text-sm text-muted">{detail}</p>
      <Link ref={link} href={href}
        className="mt-3 flex h-9 items-center justify-center rounded-lg bg-demand-5 text-sm font-medium text-surface hover:bg-demand-4 max-lg:h-11">
        Open station
      </Link>
    </section>
  );
}
