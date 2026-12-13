/** Cross-section of the car body: vertical sides, rounded corner, roof arc. */
import {
  BODY_BOTTOM_M,
  BODY_WIDTH_M,
  ROOF_EDGE_M,
  ROOF_FILLET_M,
  ROOF_TOP_M,
} from '../../src/sim/e235Body.ts';

export type Pt = [number, number];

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
}

export interface BodySection {
  /** Whole outline, counter-clockwise, starting at the bottom-left corner. */
  closed: Pt[];
  /** Rounded corner right (+x) and left, counter-clockwise like `closed`. */
  fillets: [Pt[], Pt[]];
  /** Roof arc from right to left, sharing its end points with the fillets. */
  roof: Pt[];
  /** Height of the top of the vertical side wall. */
  sideTop: number;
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
};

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
  const left = fillet.map(([x, y]): Pt => [-x, y]);
  const closed: Pt[] = [[-w, p.bottom], [w, p.bottom], ...fillet, ...roof.slice(1, -1), ...[...left].reverse()];
  const heightAt = (x: number): number => {
    const ax = Math.min(Math.abs(x), w);
    if (ax <= tx) return cy + Math.sqrt(radius * radius - ax * ax);
    return fy + Math.sqrt(Math.max(0, p.fillet ** 2 - (ax - fx) ** 2));
  };
  return { closed, fillets: [fillet, [...left].reverse()], roof, sideTop: fy, heightAt };
}

/** Polygon scaled in x (for the tapered front corner). */
export function scaleX(pts: Pt[], s: number): Pt[] {
  return pts.map(([x, y]): Pt => [x * s, y]);
}
