/**
 * Under the cab front (photo U2): skirt plate with the cut-out around the
 * coupler, and what shows between it and the mask: coupler, hose
 * couplings, the bar under the coupler and the dark end of the underframe.
 */
import * as F from '../../src/sim/e235Front.ts';
import { cap, loft, roundedRect, type Ring } from './loft.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { boxFromTo } from './shapes.ts';

// PLACEHOLDER(e235-front-geometry): depth of the skirt behind the face at
// the middle, how far its ends curve back (plan view), plate thickness;
// depth of the equipment behind it.
const SKIRT_BACK_M = 0.1;
const SKIRT_BEND_M = 0.15;
const SKIRT_THICKNESS_M = 0.08;
const UNDERFRAME_BACK_M = 0.5;

/** Upper and lower edge of the skirt at lateral position x. */
function edges(x: number): [number, number] {
  const ax = Math.abs(x);
  const [bx, by] = F.SKIRT_CUT_BOTTOM;
  const t = F.SKIRT_CUT_TOP_HALF_M;
  const top = ax <= bx ? by : ax < t ? by + ((F.SKIRT_TOP_M - by) * (ax - bx)) / (t - bx) : F.SKIRT_TOP_M;
  const r = F.SKIRT_CORNER_M;
  const c = F.SKIRT_HALF_WIDTH_M - r;
  const bottom = ax <= c ? F.SKIRT_BOTTOM_M : F.SKIRT_BOTTOM_M + r - Math.sqrt(Math.max(0, r * r - (ax - c) ** 2));
  return [top, bottom];
}

/**
 * Lateral stations, ascending. The ends of the chamfers come twice, so that
 * the shading breaks there; the rounded corners get several.
 */
function stations(): number[] {
  const r = F.SKIRT_CORNER_M;
  const c = F.SKIRT_HALF_WIDTH_M - r;
  const [bx] = F.SKIRT_CUT_BOTTOM;
  const t = F.SKIRT_CUT_TOP_HALF_M;
  const half = [0, bx, bx, t, t, (t + c) / 2, c];
  for (let i = 1; i <= 6; i++) half.push(c + r * Math.sin((Math.PI / 2) * (i / 6)));
  return [...half.slice(1).reverse().map((x) => -x), ...half];
}

/**
 * The plate, lofted across the car: a thin section (front face, top,
 * back, bottom) at each station, its front face curving back towards the
 * ends. Built along z and turned so that the loft runs along x.
 */
function plate(parts: Parts, zFace: number): void {
  const w = F.SKIRT_HALF_WIDTH_M;
  const rings: Ring[] = stations().map((x) => {
    const [top, bottom] = edges(x);
    const zf = zFace - SKIRT_BACK_M - SKIRT_BEND_M * (x / w) ** 2;
    const zb = zf - SKIRT_THICKNESS_M;
    // Section in the (z, y) plane; after the turn below, ring "z" is model −x.
    const pts: Pt[] = [
      [zb, bottom],
      [zf, bottom],
      [zf, top],
      [zb, top],
    ];
    return { pts, z: -x };
  });
  rings.reverse();
  const turn = (g: ReturnType<typeof loft>) => {
    // (a, y, c) → (x = −c, y, z = a)
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i);
      const c = p.getZ(i);
      p.setXYZ(i, -c, p.getY(i), a);
    }
    g.computeVertexNormals();
    return g;
  };
  parts.add('underfloor', turn(loft(rings, true, 30)), 'underfloor');
  const first = rings[0]!;
  const last = rings[rings.length - 1]!;
  parts.add('underfloor', turn(cap(first.pts, first.z, -1)), 'underfloor');
  parts.add('underfloor', turn(cap(last.pts, last.z, 1)), 'underfloor');
}

export function addUnderFront(parts: Parts, zFace: number): void {
  plate(parts, zFace);
  // Dark end of the underframe behind everything (also stands in for the
  // shadow under the car, which the scene lights do not cast).
  const top = F.MASK_BOTTOM_M + 0.05;
  const bottom = F.SKIRT_BOTTOM_M;
  parts.add('black', cap(roundedRect(0, (top + bottom) / 2, 2 * (F.SKIRT_HALF_WIDTH_M - 0.05), top - bottom, 0), zFace - UNDERFRAME_BACK_M, 1), 'black');
  const [h0, h1, hb, ht] = F.HOSE_COUPLINGS;
  for (const s of [-1, 1]) {
    parts.add('wheel', boxFromTo(Math.min(s * h0, s * h1), hb, zFace - 0.4, Math.max(s * h0, s * h1), ht, zFace - 0.22), 'hoses');
  }
  const [bw, bb, bt] = F.COUPLER_BAR;
  parts.add('wheel', boxFromTo(-bw, bb, zFace - 0.32, bw, bt, zFace - 0.18), 'hoses');
  const y = F.COUPLER_HEIGHT_M;
  parts.add('bogie', boxFromTo(-0.08, y - 0.08, zFace - 0.9, 0.08, y + 0.08, zFace - 0.15), 'bogie');
  const w = F.COUPLER_HEAD_WIDTH_M / 2;
  const h = F.COUPLER_HEAD_HEIGHT_M / 2;
  parts.add('wheel', boxFromTo(-w, y - h, zFace - 0.16, w, y + h, zFace - 0.01), 'coupler');
}
