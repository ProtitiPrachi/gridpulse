export interface Point {
  x: number;
  y: number;
}

/** Point at `angle` (0 = 12 o'clock, clockwise, radians) and `radius` around the centre `c`. */
export function pointAt(c: number, radius: number, angle: number): Point {
  return { x: c + radius * Math.sin(angle), y: c - radius * Math.cos(angle) };
}

/**
 * One ring segment as an SVG path. `gap` is a distance, not an angle, so the gap between
 * neighbours has the same width at the inner and the outer edge.
 */
export function segmentPath(c: number, inner: number, outer: number, from: number, to: number, gap: number): string {
  const trim = (radius: number) => Math.asin(gap / 2 / radius);
  const large = to - from > Math.PI ? 1 : 0;
  const a = pointAt(c, outer, from + trim(outer));
  const b = pointAt(c, outer, to - trim(outer));
  const d = pointAt(c, inner, to - trim(inner));
  const e = pointAt(c, inner, from + trim(inner));
  const xy = (p: Point) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  return `M${xy(a)}A${outer} ${outer} 0 ${large} 1 ${xy(b)}L${xy(d)}A${inner} ${inner} 0 ${large} 0 ${xy(e)}Z`;
}
