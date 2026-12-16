/**
 * E259 cross-section with its paint: white body (ポーラホワイト), carmine
 * roof (ホリゾンタルカーマイン) from the rounded shoulder up (ja; photos on
 * Wikimedia Commons). The black window band is laid on the side (sides.ts);
 * over the cab doors the shoulder fillet is grey (2023 colours). The ring
 * is lofted strip by strip so each colour is its own strip.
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

type Strip = 'bottom' | 'side' | 'fillet' | 'roof';

export interface BandRing {
  section: BodySection;
  /** Closed outline, counter-clockwise, starting at the bottom-left corner. */
  pts: Pt[];
  strips: { strip: Strip; idx: number[] }[];
  /** Index of the right shoulder (top of the vertical side, start of the roof colour). */
  shoulderRight: number;
  /** Index where the right shoulder fillet meets the roof arc. */
  filletRight: number;
  /** Index of the crown (x = 0); the right half runs from 1 to here. */
  crown: number;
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
  const filletRight = shoulderRight + fr.length - 1;
  const shoulderLeft = shoulderRight + top.length + 1;
  const filletLeft = shoulderLeft - (fl.length - 1);
  const n = pts.length;
  return {
    section: s,
    pts,
    shoulderRight,
    filletRight,
    crown: (shoulderRight + shoulderLeft) / 2,
    strips: [
      { strip: 'bottom', idx: [0, 1] },
      { strip: 'side', idx: range(1, shoulderRight) },
      { strip: 'fillet', idx: range(shoulderRight, filletRight) },
      { strip: 'roof', idx: range(filletRight, filletLeft) },
      { strip: 'fillet', idx: range(filletLeft, shoulderLeft) },
      { strip: 'side', idx: [...range(shoulderLeft, n - 1), 0] },
    ],
  };
}

/** One ring of a loft: points (same count as the band ring) and z per point. */
export interface BodyRing {
  pts: Pt[];
  z: number | number[];
}

const STRIP_MATERIAL: Record<Strip, MaterialName> = { bottom: 'underfloor', side: 'nexWhite', fillet: 'nexRed', roof: 'nexRed' };

/** Ring index (right side) of the lowest point of the upright wall, above the narrowing. */
export function uprightFrom(ring: BandRing): number {
  const s = ring.section;
  for (let i = 1; i <= ring.shoulderRight; i++) if (ring.pts[i]![1] >= s.taperTop - 1e-9) return i;
  return ring.shoulderRight;
}

/** Height of the lowest point of the upright wall (the bottom of a window opening, sides.ts). */
export function uprightBottom(ring: BandRing): number {
  return ring.pts[uprightFrom(ring)]![1];
}

/** Rings cut to [z0, z1] (scalar z, constant section there). */
function cutRings(rings: BodyRing[], z0: number, z1: number): BodyRing[] {
  const zs = rings.map((r) => r.z as number);
  const inside = rings.filter((_, i) => zs[i]! > z0 && zs[i]! < z1);
  const at = (z: number): BodyRing => {
    const exact = rings.find((_, i) => Math.abs(zs[i]! - z) < 1e-9);
    if (exact) return exact;
    const i = Math.max(0, zs.findIndex((v) => v > z) - 1);
    return { pts: rings[i]!.pts, z };
  };
  return z1 - z0 > 1e-6 ? [at(z0), ...inside, at(z1)] : [];
}

/**
 * Lofts the strips through the rings; `paint` overrides strip colours (grey
 * shoulder at the cab). With `opening` the upright wall is left out between
 * its z0 and z1: there the window wall with its openings takes over.
 */
export function loftBands(parts: Parts, ring: BandRing, rings: BodyRing[], paint: Partial<Record<Strip, MaterialName>> = {}, opening?: { z0: number; z1: number }): void {
  const n = ring.pts.length;
  const from = uprightFrom(ring);
  const upper = new Set<number>();
  for (let i = from; i <= ring.shoulderRight; i++) upper.add(i).add((n + 1 - i) % n);
  const add = (material: MaterialName, idx: number[], part: BodyRing[]) => {
    if (part.length < 2) return;
    const sub = part.map((r) => ({
      pts: idx.map((i) => r.pts[i]!),
      z: typeof r.z === 'number' ? r.z : idx.map((i) => (r.z as number[])[i]!),
    }));
    parts.add(material, loft(sub, false));
  };
  for (const { strip, idx } of ring.strips) {
    const material = paint[strip] ?? STRIP_MATERIAL[strip];
    if (!opening || strip !== 'side') {
      add(material, idx, rings);
      continue;
    }
    // Lower wall (with the narrowing) all along, the upright part only outside the opening.
    const top = idx.filter((i) => upper.has(i));
    const low = idx.filter((i) => !upper.has(i) || i === from || i === (n + 1 - from) % n);
    add(material, low, rings);
    const zs = rings.map((r) => r.z as number);
    add(material, top, cutRings(rings, zs[0]!, opening.z0));
    add(material, top, cutRings(rings, opening.z1, zs.at(-1)!));
  }
}
