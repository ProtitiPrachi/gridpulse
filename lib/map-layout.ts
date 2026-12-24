/**
 * Where things go on the map, in pixels. No map library here, so the rings can be placed
 * (and tested) even when the map itself cannot be drawn.
 */

export interface LngLat { lng: number; lat: number }
export interface Camera extends LngLat { zoom: number }
export interface Size { width: number; height: number }

/** Web Mercator, the projection MapLibre uses. The whole world is a square from 0 to 1. */
const mercatorX = (lng: number) => (lng + 180) / 360;
const mercatorY = (lat: number) => (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2;
const lngOf = (x: number) => x * 360 - 180;
const latOf = (y: number) => (Math.atan(Math.exp((1 - 2 * y) * Math.PI)) * 360) / Math.PI - 90;
/** Width of the world in pixels. */
const worldSize = (zoom: number) => 512 * 2 ** zoom;

/** Pixel position of a place, measured from the top left of the map. */
export function project(place: LngLat, camera: Camera, size: Size): { x: number; y: number } {
  const world = worldSize(camera.zoom);
  return {
    x: (mercatorX(place.lng) - mercatorX(camera.lng)) * world + size.width / 2,
    y: (mercatorY(place.lat) - mercatorY(camera.lat)) * world + size.height / 2,
  };
}

/** The closest view that shows every place with some room around the edge. */
export function fitCamera(places: LngLat[], size: Size, padding: number, maxZoom: number): Camera {
  const xs = places.map((p) => mercatorX(p.lng));
  const ys = places.map((p) => mercatorY(p.lat));
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const zoomFor = (pixels: number, span: number) => Math.log2(Math.max(pixels - 2 * padding, 1) / (512 * span));
  const zoom = Math.min(maxZoom, zoomFor(size.width, right - left), zoomFor(size.height, bottom - top));
  return { lng: lngOf((left + right) / 2), lat: latOf((top + bottom) / 2), zoom };
}

/** A view that puts one place in the middle, or `up` pixels above the middle. */
export function cameraOn(place: LngLat, zoom: number, up = 0): Camera {
  return { lng: place.lng, lat: latOf(mercatorY(place.lat) + up / worldSize(zoom)), zoom };
}

export interface Ring {
  id: string;
  area: string;
  x: number;
  y: number;
  /** Radius. */
  r: number;
  /** How hard it is to push. Urgent stations are heavy, so they stay near their true place. */
  weight: number;
}

export interface PlacedRing extends Ring {
  /** The station's true position. */
  homeX: number;
  homeY: number;
}

const MAX_PASSES = 80;
/** Centres are never closer than this, so two 24px buttons do not overlap. */
const MIN_DISTANCE = 24;
const RING_GAP = 6;

/** Pushes overlapping rings apart, two at a time, until none overlap. */
export function spreadRings(rings: Ring[]): PlacedRing[] {
  const placed = rings.map((ring) => ({ ...ring, homeX: ring.x, homeY: ring.y }));
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    let moved = false;
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        if (pushApart(placed[i], placed[j])) moved = true;
      }
    }
    if (!moved) break;
  }
  return placed;
}

function pushApart(a: PlacedRing, b: PlacedRing): boolean {
  const needed = Math.max(MIN_DISTANCE, a.r + b.r + RING_GAP);
  const samePlace = a.x === b.x && a.y === b.y;
  const dx = samePlace ? 1 : b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const missing = needed - (samePlace ? 0 : distance);
  if (missing < 0.01) return false;
  // Each one moves in proportion to the other's weight.
  const step = missing / distance / (a.weight + b.weight);
  a.x -= dx * step * b.weight;
  a.y -= dy * step * b.weight;
  b.x += dx * step * a.weight;
  b.y += dy * step * a.weight;
  return true;
}

export interface MapLabel {
  text: string;
  /** The edge next to the rings: the text's right end when side is "left", its left end when "right". */
  x: number;
  /** Middle of the line. */
  y: number;
  side: "left" | "right";
  /** True for the one station name, false for areas. */
  station: boolean;
}

const LABEL_GAP = 8;
const LABEL_ROW = 18;
/** Average width of a 14px letter. Close enough to tell whether two labels would touch. */
const LETTER = 7.6;

/** Names each area beside its rings, and the most urgent station beside its own ring. */
export function placeLabels(rings: PlacedRing[], top: { id: string; name: string } | null): MapLabel[] {
  if (rings.length === 0) return [];
  const topRing = rings.find((ring) => ring.id === top?.id);
  const station = top && topRing ? stationLabel(topRing, top.name, rings) : null;
  const areas = [...Map.groupBy(rings, (ring) => ring.area)];
  // With one area on the map its name is already in the filter.
  if (areas.length === 1) return station ? [station] : [];

  const centre = mean(rings.map((ring) => ring.homeX));
  const labels: MapLabel[] = station ? [station] : [];
  for (const side of ["left", "right"] as const) {
    const column = areas
      .filter(([, group]) => (mean(group.map((ring) => ring.homeX)) < centre ? "left" : "right") === side)
      .map(([text, group]) => ({ text, y: mean(group.map((ring) => ring.y)) }))
      .sort((a, b) => a.y - b.y);
    let lowest = -Infinity;
    for (const { text, y } of column) {
      let label = areaLabel(text, Math.max(y, lowest + LABEL_ROW), side, rings);
      if (station && touches(label, station)) label = areaLabel(text, station.y + LABEL_ROW, side, rings);
      lowest = label.y;
      labels.push(label);
    }
  }
  return labels;
}

/** Outside the last ring that this line of text would run into. */
function areaLabel(text: string, y: number, side: "left" | "right", rings: Ring[]): MapLabel {
  const row = rings.filter((ring) => Math.abs(ring.y - y) < ring.r + LABEL_ROW / 2);
  const inRow = row.length > 0 ? row : rings;
  const x = side === "left"
    ? Math.min(...inRow.map((ring) => ring.x - ring.r)) - LABEL_GAP
    : Math.max(...inRow.map((ring) => ring.x + ring.r)) + LABEL_GAP;
  return { text, x, y, side, station: false };
}

/** Beside its ring where there is room, trying a little higher and lower before giving up on that side. */
function stationLabel(ring: Ring, name: string, rings: Ring[]): MapLabel {
  const others = rings.filter((other) => other.id !== ring.id);
  for (const shift of [0, -8, 8, -14, 14, -20, 20]) {
    for (const side of ["right", "left"] as const) {
      const x = side === "right" ? ring.x + ring.r + LABEL_GAP : ring.x - ring.r - LABEL_GAP;
      const label: MapLabel = { text: name, x, y: ring.y + shift, side, station: true };
      if (!others.some((other) => covers(label, other))) return label;
    }
  }
  return { ...areaLabel(name, ring.y, "left", rings), station: true };
}

const leftOf = (label: MapLabel) => (label.side === "right" ? label.x : label.x - label.text.length * LETTER);
const rightOf = (label: MapLabel) => leftOf(label) + label.text.length * LETTER;

const covers = (label: MapLabel, ring: Ring): boolean =>
  ring.x + ring.r > leftOf(label) && ring.x - ring.r < rightOf(label) && Math.abs(ring.y - label.y) < ring.r + LABEL_ROW / 2;

const touches = (a: MapLabel, b: MapLabel): boolean =>
  Math.abs(a.y - b.y) < LABEL_ROW && leftOf(a) < rightOf(b) + LABEL_GAP && leftOf(b) < rightOf(a) + LABEL_GAP;

const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;
