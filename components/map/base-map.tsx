"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import MapView, { AttributionControl, type MapRef, type ViewStateChangeEvent } from "react-map-gl/maplibre";
import type { Camera } from "@/lib/map-layout";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useBaseStyle } from "./base-style";

/** MapLibre draws tiles in a worker file of its own, which the bundler has to be told about. */
const workerUrl = new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href;
const GLIDE_MS = 600;

interface BaseMapProps {
  /** Where the map should be. It glides there whenever this changes. */
  target: Camera;
  onCamera: (camera: Camera, moving: boolean) => void;
  /** The station card. It shares the bottom right corner with the zoom buttons. */
  children: ReactNode;
}

/** Streets and rivers only. Stations are drawn by MapMarks on top, so they survive when this fails. */
export function BaseMap({ target, onCamera, children }: BaseMapProps) {
  const reduced = useReducedMotion();
  const { style, failed: styleFailed } = useBaseStyle();
  const [map, setMap] = useState<MapRef | null>(null);
  const [tiles, setTiles] = useState<"waiting" | "drawn" | "failed">("waiting");
  const failed = styleFailed || tiles === "failed";
  const duration = reduced ? 0 : GLIDE_MS;

  useEffect(() => {
    // "essential" because useReducedMotion has already decided the duration.
    map?.easeTo({ center: [target.lng, target.lat], zoom: target.zoom, duration, essential: true });
  }, [map, target, duration]);

  const report = (moving: boolean) => ({ viewState }: ViewStateChangeEvent) =>
    onCamera({ lng: viewState.longitude, lat: viewState.latitude, zoom: viewState.zoom }, moving);

  return (
    <>
      <div className="absolute right-4 bottom-4 left-4 z-20 flex flex-col items-end gap-2 max-xl:bottom-10 pointer-events-none *:pointer-events-auto">
        {map && (
          <div className="grid divide-y divide-line overflow-hidden rounded-lg bg-surface shadow-lg">
            <ZoomButton label="Zoom in" onClick={() => map.zoomIn({ duration: duration / 2 })}><Plus size={16} aria-hidden="true" /></ZoomButton>
            <ZoomButton label="Zoom out" onClick={() => map.zoomOut({ duration: duration / 2 })}><Minus size={16} aria-hidden="true" /></ZoomButton>
          </div>
        )}
        {children}
      </div>
      {/* The "use Ctrl to zoom" curtain is hidden: it would flash every time someone scrolls the page. */}
      {/* MapLibre's own class sets position: relative, so the size has to come from this wrapper. */}
      <div className="absolute inset-0 z-0 [&_.maplibregl-cooperative-gesture-screen]:hidden [&_.maplibregl-ctrl-attrib]:font-sans">
        {style && (
          <MapView
            ref={setMap}
            workerUrl={workerUrl}
            mapStyle={style}
            initialViewState={{ longitude: target.lng, latitude: target.lat, zoom: target.zoom }}
            cooperativeGestures
            dragRotate={false}
            touchPitch={false}
            attributionControl={false}
            onMove={report(true)}
            onMoveEnd={report(false)}
            onSourceData={(event) => event.tile && setTiles("drawn")}
            onError={() => setTiles((now) => (now === "drawn" ? now : "failed"))}
          >
            {!failed && <AttributionControl compact={false} position="bottom-left" />}
          </MapView>
        )}
      </div>
      {failed && (
        <p role="status" className="absolute bottom-2 left-4 z-10 text-xs text-muted">
          The street map did not load. Stations are still in their places.
        </p>
      )}
    </>
  );
}

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className="grid size-8 place-items-center text-ink -outline-offset-2 hover:bg-ground max-lg:size-11">
      {children}
    </button>
  );
}
