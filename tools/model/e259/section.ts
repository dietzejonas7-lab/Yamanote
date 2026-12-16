/**
 * E259 cross-section with its paint bands: white lower body, black window
 * band up to the roof shoulder, carmine roof (ja: ポーラホワイト,
 * コズミックブラック, ホリゾンタルカーマイン). The ring is lofted strip by
 * strip so each band is its own colour.
 */
import {
  E259_BAND_BOTTOM_M,
  E259_BODY_BOTTOM_M,
  E259_BODY_WIDTH_M,
  E259_ROOF_EDGE_M,
  E259_ROOF_FILLET_M,
  E259_ROOF_TOP_M,
} from '../../../src/sim/e259.ts';
import { loft } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import { type BodySection, type ProfileSpec, type Pt, bodySection } from '../profile.ts';

// PLACEHOLDER(e259-body): narrowing of the lower side (like the E235).
export const E259_SECTION: ProfileSpec = {
  halfWidth: E259_BODY_WIDTH_M / 2,
  bottom: E259_BODY_BOTTOM_M,
  crown: E259_ROOF_TOP_M,
  edge: E259_ROOF_EDGE_M,
  fillet: E259_ROOF_FILLET_M,
  segments: 10,
  taper: [
    [0.95, 0.1],
    [1.1, 0.075],
    [1.3, 0.045],
    [1.5, 0.02],
    [1.7, 0],
  ],
};

export interface BandStrip {
  material: MaterialName;
  /** Indices into the ring, in order (an open strip). */
  idx: number[];
}

export interface BandRing {
  section: BodySection;
  /** Closed outline, counter-clockwise, starting at the bottom-left corner. */
  pts: Pt[];
  strips: BandStrip[];
  /** Index of the right band edge and right shoulder (top of the vertical side). */
  bandRight: number;
  shoulderRight: number;
}

const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function e259Ring(): BandRing {
  const s = bodySection(E259_SECTION);
  const lower = s.side(s.bottom, E259_BAND_BOTTOM_M, 8);
  const upper = s.side(E259_BAND_BOTTOM_M, s.sideTop, 6).slice(1);
  const right = [...lower, ...upper];
  const [fr, fl] = s.fillets;
  const top = [...fr.slice(1), ...s.roof.slice(1, -1), ...fl.slice(0, -1)];
  const mirror = ([x, y]: Pt): Pt => [-x, y];
  const left = [...right].reverse().map(mirror);
  // Bottom-left corner, right side up, over the roof, left side down (without the corner again).
  const pts: Pt[] = [left.at(-1)!, ...right, ...top, ...left.slice(0, -1)];
  const r0 = 1;
  const bandRight = r0 + lower.length - 1;
  const shoulderRight = r0 + right.length - 1;
  const shoulderLeft = shoulderRight + top.length + 1;
  const bandLeft = shoulderLeft + upper.length;
  const n = pts.length;
  return {
    section: s,
    pts,
    bandRight,
    shoulderRight,
    strips: [
      { material: 'underfloor', idx: [0, r0] },
      { material: 'nexWhite', idx: range(r0, bandRight) },
      { material: 'black', idx: range(bandRight, shoulderRight) },
      { material: 'nexRed', idx: range(shoulderRight, shoulderLeft) },
      { material: 'black', idx: range(shoulderLeft, bandLeft) },
      { material: 'nexWhite', idx: [...range(bandLeft, n - 1), 0] },
    ],
  };
}

/** One ring of a loft: points (same count as the band ring) and z per point. */
export interface BodyRing {
  pts: Pt[];
  z: number | number[];
}

/** Lofts the band strips through the rings. */
export function loftBands(parts: Parts, ring: BandRing, rings: BodyRing[]): void {
  for (const { material, idx } of ring.strips) {
    const sub = rings.map((r) => ({
      pts: idx.map((i) => r.pts[i]!),
      z: typeof r.z === 'number' ? r.z : idx.map((i) => (r.z as number[])[i]!),
    }));
    parts.add(material, loft(sub, false));
  }
}
