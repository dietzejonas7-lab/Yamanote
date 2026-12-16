/**
 * E259 cross-section with its paint: white body (ポーラホワイト), carmine
 * roof (ホリゾンタルカーマイン) from the rounded shoulder up (ja; photos on
 * Wikimedia Commons). The black window band is laid on the side (sides.ts).
 * The ring is lofted strip by strip so each colour is its own strip.
 */
import {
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

// PLACEHOLDER(e259-body): the lower side draws in a little (photos), amount estimated.
export const E259_SECTION: ProfileSpec = {
  halfWidth: E259_BODY_WIDTH_M / 2,
  bottom: E259_BODY_BOTTOM_M,
  crown: E259_ROOF_TOP_M,
  edge: E259_ROOF_EDGE_M,
  fillet: E259_ROOF_FILLET_M,
  segments: 12,
  taper: [
    [0.95, 0.09],
    [1.1, 0.06],
    [1.3, 0.032],
    [1.5, 0.012],
    [1.7, 0],
  ],
};

type Strip = 'bottom' | 'side' | 'roof';

export interface BandRing {
  section: BodySection;
  /** Closed outline, counter-clockwise, starting at the bottom-left corner. */
  pts: Pt[];
  strips: { strip: Strip; idx: number[] }[];
  /** Index of the right shoulder (top of the vertical side, start of the roof colour). */
  shoulderRight: number;
}

const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function e259Ring(): BandRing {
  const s = bodySection(E259_SECTION);
  const right = s.side(s.bottom, s.sideTop, 14);
  const [fr, fl] = s.fillets;
  const top = [...fr.slice(1), ...s.roof.slice(1, -1), ...fl.slice(0, -1)];
  const mirror = ([x, y]: Pt): Pt => [-x, y];
  const left = [...right].reverse().map(mirror);
  // Bottom-left corner, right side up, over the roof, left side down (without the corner again).
  const pts: Pt[] = [left.at(-1)!, ...right, ...top, ...left.slice(0, -1)];
  const shoulderRight = right.length;
  const shoulderLeft = shoulderRight + top.length + 1;
  const n = pts.length;
  return {
    section: s,
    pts,
    shoulderRight,
    strips: [
      { strip: 'bottom', idx: [0, 1] },
      { strip: 'side', idx: range(1, shoulderRight) },
      { strip: 'roof', idx: range(shoulderRight, shoulderLeft) },
      { strip: 'side', idx: [...range(shoulderLeft, n - 1), 0] },
    ],
  };
}

/** One ring of a loft: points (same count as the band ring) and z per point. */
export interface BodyRing {
  pts: Pt[];
  z: number | number[];
}

const STRIP_MATERIAL: Record<Strip, MaterialName> = { bottom: 'underfloor', side: 'nexWhite', roof: 'nexRed' };

/** Lofts the strips through the rings; `roof` overrides the roof colour (white over the cab). */
export function loftBands(parts: Parts, ring: BandRing, rings: BodyRing[], roof: MaterialName = 'nexRed'): void {
  for (const { strip, idx } of ring.strips) {
    const sub = rings.map((r) => ({
      pts: idx.map((i) => r.pts[i]!),
      z: typeof r.z === 'number' ? r.z : idx.map((i) => (r.z as number[])[i]!),
    }));
    parts.add(strip === 'roof' ? roof : STRIP_MATERIAL[strip], loft(sub, false));
  }
}
