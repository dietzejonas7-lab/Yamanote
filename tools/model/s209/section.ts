/**
 * Cross-section and livery bands of the 209-500 body (src/sim/s209.ts):
 * widened body with the lower narrowing of the E231/E235 family.
 */
import {
  S209_BODY_BOTTOM_M,
  S209_BODY_WIDTH_M,
  S209_MAROON_M,
  S209_ORANGE_M,
  S209_ROOF_EDGE_M,
  S209_ROOF_FILLET_M,
  S209_ROOF_TOP_M,
  S209_WHITE_LINE_M,
} from '../../../src/sim/s209.ts';
import { SIDE_TAPER_M } from '../../../src/sim/e235Body.ts';
import type { MaterialName } from '../materials.ts';
import { bodySection, type BodySection, type ProfileSpec, type Pt } from '../profile.ts';

// PLACEHOLDER(s209-body): the narrowing of the lower body side is taken from the E235 (same body family).
export const S209_SECTION: ProfileSpec = {
  halfWidth: S209_BODY_WIDTH_M / 2,
  bottom: S209_BODY_BOTTOM_M,
  crown: S209_ROOF_TOP_M,
  edge: S209_ROOF_EDGE_M,
  fillet: S209_ROOF_FILLET_M,
  segments: 10,
  taper: SIDE_TAPER_M,
};

export function s209Section(): BodySection {
  return bodySection(S209_SECTION);
}

/** Heights where the lower body side changes colour, ascending. */
export const LOWER_BAND_EDGES: readonly number[] = [S209_MAROON_M[0], S209_WHITE_LINE_M[0], S209_ORANGE_M[0], S209_ORANGE_M[1]];

/** Colour of the body side at height y below the windows (stainless, maroon, white line, orange). */
export function lowerBand(y: number): MaterialName {
  if (y >= S209_ORANGE_M[0] && y < S209_ORANGE_M[1]) return 's209Orange';
  if (y >= S209_WHITE_LINE_M[0] && y < S209_WHITE_LINE_M[1]) return 's209White';
  if (y >= S209_MAROON_M[0] && y < S209_MAROON_M[1]) return 's209Maroon';
  return 'stainless';
}

/**
 * The outline with extra points where its sides cross the heights `cuts`,
 * so surfaces lofted through it can change colour exactly there. Outlines
 * of the same structure gain the same number of points.
 */
export function withCuts(pts: Pt[], cuts: readonly number[]): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    out.push(a);
    const between = cuts.filter((y) => (a[1] - y) * (b[1] - y) < 0);
    between.sort((p, q) => (b[1] > a[1] ? p - q : q - p));
    for (const y of between) {
      const t = (y - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t, y]);
    }
  }
  return out;
}

/** The right (+x) side wall from y0 to y1 with points at every band edge in between. */
export function sideWithCuts(s: BodySection, y0: number, y1: number): Pt[] {
  const pts = s.side(y0, y1, 8);
  return withCuts(pts, LOWER_BAND_EDGES).filter((p, i, all) => i === 0 || p[1] > all[i - 1]![1] + 1e-6);
}
