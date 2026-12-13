/** Outlines in the x/y plane for the cab front: arched or straight tops, rounded corners, insets. */
import { E235_SECTION, bodySection, type Pt } from './profile.ts';

const CORNER_STEPS = 5;

function arc(cx: number, cy: number, r: number, a0: number, a1: number, steps = CORNER_STEPS): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

export interface OutlineSpec {
  halfWidth: number;
  /** Highest point, on the centre line. */
  crown: number;
  bottom: number;
  topCorner: number;
  /** Radius of the lower corners; 0 for square corners. */
  bottomCorner?: number;
  /** Sides narrowing at the bottom like the body (default true). */
  tapered?: boolean;
  /** Straight top instead of the body's roof arc (default false). */
  flatTop?: boolean;
}

/** A straight top is a roof arc with (almost) no rise. */
const FLAT_RISE_M = 1e-4;

/**
 * Counter-clockwise outline: the body's roof circle shifted to `crown` (or
 * a straight top), rounded top corners, sides at ±halfWidth, flat bottom
 * with optionally rounded corners. The point count depends only on whether
 * bottomCorner > 0, so outlines can be morphed into each other.
 */
export function archedOutline(o: OutlineSpec): Pt[] {
  const body = E235_SECTION;
  const { halfWidth, crown, bottom } = o;
  const r = o.bottomCorner ?? 0;
  const rise = o.flatTop ? FLAT_RISE_M : body.crown - body.edge;
  const radius = (body.halfWidth ** 2 + rise * rise) / (2 * rise);
  const edge = crown - radius + Math.sqrt(radius * radius - halfWidth * halfWidth);
  const s = bodySection({
    ...body,
    halfWidth,
    crown,
    bottom: bottom + Math.max(r, 0),
    edge,
    fillet: o.topCorner,
    taper: (o.tapered ?? true) ? body.taper : [],
  });
  if (r <= 0) return s.closed;
  // The section starts at bottom + r; its two lowest points become the corners.
  const x = s.closed[1]![0];
  return [
    ...arc(-x + r, bottom + r, r, Math.PI, 1.5 * Math.PI),
    ...arc(x - r, bottom + r, r, 1.5 * Math.PI, 2 * Math.PI),
    ...s.closed.slice(2),
  ];
}

/** Rectangle with separate radii for the lower and the upper corners. */
export function rect4(x0: number, x1: number, y0: number, y1: number, rBottom: number, rTop: number): Pt[] {
  const corner = (cx: number, cy: number, r: number, a0: number): Pt[] =>
    r > 0 ? arc(cx, cy, r, a0, a0 + Math.PI / 2) : [[cx, cy]];
  return [
    ...corner(x0 + rBottom, y0 + rBottom, rBottom, Math.PI),
    ...corner(x1 - rBottom, y0 + rBottom, rBottom, 1.5 * Math.PI),
    ...corner(x1 - rTop, y1 - rTop, rTop, 0),
    ...corner(x0 + rTop, y1 - rTop, rTop, 0.5 * Math.PI),
  ];
}

/** Convex counter-clockwise polygon moved inwards by d (mitred corners). */
export function inset(pts: Pt[], d: number): Pt[] {
  const n = pts.length;
  const normal = (a: Pt, b: Pt): Pt => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy);
    return [-dy / l, dx / l];
  };
  return pts.map((p, i) => {
    const n1 = normal(pts[(i - 1 + n) % n]!, p);
    const n2 = normal(p, pts[(i + 1) % n]!);
    let mx = n1[0] + n2[0];
    let my = n1[1] + n2[1];
    const ml = Math.hypot(mx, my);
    mx /= ml;
    my /= ml;
    const k = d / (mx * n1[0] + my * n1[1]);
    return [p[0] + mx * k, p[1] + my * k];
  });
}

/**
 * Inserts a rectangular cut-out into the lower edge of an outline made by
 * archedOutline with rounded lower corners.
 */
export function withNotch(pts: Pt[], halfWidth: number, top: number): Pt[] {
  const at = CORNER_STEPS + 1;
  const y = pts[at - 1]![1];
  const notch: Pt[] = [
    [-halfWidth, y],
    [-halfWidth, top],
    [halfWidth, top],
    [halfWidth, y],
  ];
  return [...pts.slice(0, at), ...notch, ...pts.slice(at)];
}
