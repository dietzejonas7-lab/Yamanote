/**
 * Cross-section of the car body: side wall narrowing towards the bottom,
 * vertical above, rounded corner, roof arc.
 */
import {
  BODY_BOTTOM_M,
  BODY_WIDTH_M,
  ROOF_EDGE_M,
  ROOF_FILLET_M,
  ROOF_TOP_M,
  SIDE_TAPER_M,
} from '../../src/sim/e235Body.ts';

export type Pt = [number, number];

/** Rows (height, inset), heights ascending, the last inset 0. */
export type Taper = readonly (readonly [number, number])[];

export interface ProfileSpec {
  halfWidth: number;
  /** Lower edge of the body side. */
  bottom: number;
  /** Roof top on the centre line. */
  crown: number;
  /** Height at which the roof arc would meet the side wall without the fillet. */
  edge: number;
  /** Radius of the rounded corner between side wall and roof. */
  fillet: number;
  /** Points on the roof arc of one half. */
  segments: number;
  /** Narrowing of the lower side wall; empty for a vertical side. */
  taper: Taper;
}

export interface BodySection {
  halfWidth: number;
  bottom: number;
  /** Whole outline, counter-clockwise, starting at the bottom-left corner. */
  closed: Pt[];
  /** Rounded corner right (+x) and left, counter-clockwise like `closed`. */
  fillets: [Pt[], Pt[]];
  /** Roof arc from right to left, sharing its end points with the fillets. */
  roof: Pt[];
  /** Height of the top of the vertical side wall. */
  sideTop: number;
  /** Where the narrowing ends (the side is vertical from here to sideTop). */
  taperTop: number;
  /** Half width of the side wall at height y. */
  sideX(y: number): number;
  /** Right (+x) side wall from y0 to y1, ascending, `steps` + 1 points. */
  side(y0: number, y1: number, steps?: number): Pt[];
  /** Roof height at lateral position x (|x| ≤ half width). */
  heightAt(x: number): number;
}

export const E235_SECTION: ProfileSpec = {
  halfWidth: BODY_WIDTH_M / 2,
  bottom: BODY_BOTTOM_M,
  crown: ROOF_TOP_M,
  edge: ROOF_EDGE_M,
  fillet: ROOF_FILLET_M,
  segments: 10,
  taper: SIDE_TAPER_M,
};

/** Points of the narrowing part of a side wall in `closed`. */
export const TAPER_STEPS = 8;

/** Inset at height y: linear between rows, extended below the first row. */
export function taperInset(taper: Taper, y: number): number {
  const n = taper.length;
  if (n < 2 || y >= taper[n - 1]![0]) return 0;
  let i = 0;
  while (i < n - 2 && y >= taper[i + 1]![0]) i++;
  const [y0, d0] = taper[i]!;
  const [y1, d1] = taper[i + 1]!;
  return d0 + ((d1 - d0) * (y - y0)) / (y1 - y0);
}

export function bodySection(p: ProfileSpec = E235_SECTION): BodySection {
  const w = p.halfWidth;
  const rise = p.crown - p.edge;
  const radius = (w * w + rise * rise) / (2 * rise);
  const cy = p.crown - radius;
  const fx = w - p.fillet;
  const fy = cy + Math.sqrt((radius - p.fillet) ** 2 - fx * fx);
  const len = Math.hypot(fx, fy - cy);
  const tx = (fx / len) * radius;
  const ty = cy + ((fy - cy) / len) * radius;

  const fillet: Pt[] = [];
  const filletEnd = Math.atan2(ty - fy, tx - fx);
  const filletSteps = 4;
  for (let i = 0; i <= filletSteps; i++) {
    const a = (filletEnd * i) / filletSteps;
    fillet.push([fx + p.fillet * Math.cos(a), fy + p.fillet * Math.sin(a)]);
  }
  const arcStart = Math.atan2(ty - cy, tx);
  const roof: Pt[] = [];
  for (let i = 0; i <= 2 * p.segments; i++) {
    const b = arcStart + ((Math.PI - 2 * arcStart) * i) / (2 * p.segments);
    roof.push([radius * Math.cos(b), cy + radius * Math.sin(b)]);
  }
  const taperTop = Math.min(fy, p.taper.length ? p.taper[p.taper.length - 1]![0] : p.bottom);
  const sideX = (y: number): number => w - taperInset(p.taper, y);
  const side = (y0: number, y1: number, steps = TAPER_STEPS): Pt[] => {
    const pts: Pt[] = [];
    for (let i = 0; i <= steps; i++) {
      const y = y0 + ((y1 - y0) * i) / steps;
      pts.push([sideX(y), y]);
    }
    return pts;
  };
  const right = side(p.bottom, Math.max(taperTop, p.bottom + 0.01));
  const mirror = ([x, y]: Pt): Pt => [-x, y];
  const left = fillet.map(mirror);
  const closed: Pt[] = [
    mirror(right[0]!),
    ...right,
    ...fillet,
    ...roof.slice(1, -1),
    ...[...left].reverse(),
    ...right.slice(1).reverse().map(mirror),
  ];
  const heightAt = (x: number): number => {
    const ax = Math.min(Math.abs(x), w);
    if (ax <= tx) return cy + Math.sqrt(radius * radius - ax * ax);
    return fy + Math.sqrt(Math.max(0, p.fillet ** 2 - (ax - fx) ** 2));
  };
  return {
    halfWidth: w,
    bottom: p.bottom,
    closed,
    fillets: [fillet, [...left].reverse()],
    roof,
    sideTop: fy,
    taperTop,
    sideX,
    side,
    heightAt,
  };
}
