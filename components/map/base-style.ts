import type { StyleSpecification } from "maplibre-gl";
import { useEffect, useState } from "react";

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/** Used when the real style cannot be fetched: an empty map that can still be moved. */
const BLANK: StyleSpecification = { version: 8, sources: {}, layers: [] };

const KEPT_LABELS = ["label_town", "label_city", "water_name_line_label", "water_name_point_label", "waterway_line_label"];

type Layer = StyleSpecification["layers"][number];
type Colors = Record<"land" | "park" | "water" | "road" | "line" | "muted", string>;

/** Hides what does not help anyone find a station: buildings, railways, boundaries, road names. */
function isKept({ id, type }: Layer): boolean {
  if (type === "symbol") return KEPT_LABELS.includes(id);
  return id !== "building" && !id.startsWith("railway") && !id.startsWith("boundary");
}

/** Quiet colours from globals.css, so the rings are the loudest thing on the map. */
function repaint(layer: Layer, colors: Colors): Layer {
  const { id } = layer;
  if (layer.type === "background") return { ...layer, paint: { "background-color": colors.land } };
  if (layer.type === "symbol") {
    return {
      ...layer,
      layout: { ...layer.layout, "text-size": 12 },
      paint: { ...layer.paint, "text-color": colors.muted, "text-opacity": 0.75 },
    };
  }
  if (layer.type === "fill") {
    if (id === "water") return { ...layer, paint: { ...layer.paint, "fill-color": colors.water } };
    if (id === "park" || id === "landcover_wood") return { ...layer, paint: { ...layer.paint, "fill-color": colors.park } };
    if (id === "landuse_residential") return { ...layer, paint: { ...layer.paint, "fill-opacity": 0.35 } };
  }
  if (layer.type === "line") {
    if (id === "waterway") return { ...layer, paint: { ...layer.paint, "line-color": colors.water } };
    if (id.endsWith("casing")) return { ...layer, paint: { ...layer.paint, "line-color": colors.line } };
    if (id.endsWith("inner")) return { ...layer, paint: { ...layer.paint, "line-color": colors.road } };
  }
  return layer;
}

function readColors(): Colors {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
  return {
    land: token("map-land"), park: token("map-park"), water: token("map-water"), road: token("map-road"),
    line: token("line"), muted: token("muted"),
  };
}

/** Fetches the street map's style and repaints it. `style` is null until that has worked or failed. */
export function useBaseStyle(): { style: StyleSpecification | null; failed: boolean } {
  const [result, setResult] = useState<{ style: StyleSpecification | null; failed: boolean }>({ style: null, failed: false });

  useEffect(() => {
    const controller = new AbortController();
    fetch(STYLE_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Map style answered with ${response.status}`);
        return response.json() as Promise<StyleSpecification>;
      })
      .then((style) => {
        const colors = readColors();
        const layers = style.layers.filter(isKept).map((layer) => repaint(layer, colors));
        setResult({ style: { ...style, layers }, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ style: BLANK, failed: true });
      });
    return () => controller.abort();
  }, []);

  return result;
}
