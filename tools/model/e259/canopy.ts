/**
 * The raised cab of the E259 (2023 colours): behind the face the roof rises
 * into a dark canopy (top 4.05 m), narrower than the body, so that a white
 * shoulder runs round it. Along its side runs the cab side window,
 * tall at the front, tapering to a point towards the rear, under a narrow
 * white brow; the brow ends at the grey shoulder strip, the dark dome ends
 * with a rounded rear in the carmine roof. Painted on one loft (paint.ts).
 * Shapes after the mod screenshots, proportions after photos (Wikimedia
 * Commons: クロE259-1, Ne003, Ne010). PLACEHOLDER(e259-front): measured (≈).
 */
import {
  E259_CAB_TOP_M,
  E259_CANOPY_FROM_TIP_M,
  E259_CANOPY_RAMP_M,
  E259_NOSE_LENGTH_M,
  E259_ROOF_TOP_M,
} from '../../../src/sim/e259.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import type { FaceZ } from './facePatch.ts';
import { type FaceEdges, FACE, smoothstep } from './face.ts';
import { arcLengths, arcWhere, type P3, type PaintRing, paintedLoft } from './paint.ts';
import type { BandRing } from './section.ts';

/** Paint lines along q, the distance (m) back from the face (nose part stretched to 1.8 m). */
const CANOPY = {
  /**
   * The canopy is narrower than the body: above the shoulder its profile is
   * drawn in by this share (≈ 0.24 m a side), leaving a white shoulder
   * outside the side windows (photo of Ne007 near Sakura, mod screenshots).
   */
  inset: 0.16,
  insetFrom: 3.0,
  insetTo: 3.35,
  /** Window sill on top of the shoulder (as on the face, FACE.sillEdge), rising by sillRise per metre of q. */
  sill: FACE.sillEdge,
  sillRise: 0.04,
  /** Window top this far (arc) below the end of the shoulder fillet; it climbs to the pillar over faceBlend. */
  topBelowFillet: -0.05,
  faceBlend: 1.0,
  /** The window keeps its height back to tailFrom (as on the mod screenshots), then narrows to its pointed rear end. */
  tailFrom: 2.6,
  tip: 3.45,
  /** Brow width (arc), a thin white line; it ends where the ramp ends. */
  brow: 0.07,
  /** Rounded front end of the grey shoulder strip. */
  greyFront: 3.0,
  greyRound: 0.3,
  /** Dark dome: full width forward of domeFrom, rounded rear end at domeRear. */
  domeFrom: 2.75,
  domeRear: 3.7,
  domeHalf: 1.3,
  /** Divider of the side window. */
  divider: 2.15,
  dividerHalf: 0.03,
};
const BAND_MATERIAL: MaterialName[] = ['nexWhite', 'nexGrey', 'glass', 'nexWhite', 'nexRed', 'nexDark'];
const FROM = E259_CANOPY_FROM_TIP_M;
const NOSE = E259_NOSE_LENGTH_M;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The profile raised into the canopy by `k` (0 body, 1 full canopy), drawn in above the shoulder. */
function raise(pts: Pt[], k: number): Pt[] {
  const c = CANOPY;
  const lift = (E259_CAB_TOP_M - E259_ROOF_TOP_M) * k;
  return pts.map(([x, y]): Pt => [x * (1 - c.inset * k * smoothstep(c.insetFrom, c.insetTo, y)), y + lift * smoothstep(3.0, E259_ROOF_TOP_M, y)]);
}

/** Right half of the cab ring at q: the ramp rises behind, the nose eases into the face. */
export function canopyRing(half: Pt[], q: number, zTip: number, zOf: FaceZ): P3[] {
  if (q >= NOSE) {
    const k = smoothstep(0, 1, (FROM - q) / E259_CANOPY_RAMP_M);
    return raise(half, k).map(([x, y]): P3 => [x, y, zTip - q]);
  }
  const t = 1 - q / NOSE;
  const e = 1 - (1 - t) ** 2;
  const zNose = zTip - NOSE;
  return raise(half, 1).map(([x, y]): P3 => {
    const xs = x * (1 - t * t * (0.02 + 0.14 * smoothstep(3.3, 3.9, y)));
    return [xs, y, zNose + e * (zOf(xs, y) - zNose)];
  });
}

/** Band edges on one ring: white | grey | glass | brow | red | dark. */
function cuts(pts: P3[], q: number, shoulder: number, fillet: number, edges: FaceEdges): number[] {
  const c = CANOPY;
  const acc = arcLengths(pts);
  const full = acc.at(-1)!;
  const sSh = acc[shoulder]!;
  const sRe = acc[fillet]!;
  const sY = (y: number) => arcWhere(pts, acc, 1, y);
  const blend = smoothstep(0, c.faceBlend, q);
  const sill = lerp(sY(c.sill + c.sillRise * q), sRe, smoothstep(c.tailFrom, c.tip, q));
  const top = lerp(sY(edges.e1), sRe - c.topBelowFillet, blend);
  const head = Math.max(sill, lerp(top, sRe, smoothstep(3.0, c.tip, q)));
  const brow = lerp(sY(edges.e2) - sY(edges.e1), c.brow, blend) * (1 - smoothstep(c.tip, FROM, q));
  const browTop = Math.min(full, head + brow);
  const u = Math.min(1, Math.max(0, (q - c.greyFront) / c.greyRound));
  const grey = q < c.greyFront ? sill : lerp(sRe, sSh, Math.sqrt(1 - (1 - u) ** 2));
  let dome = browTop;
  if (q >= c.domeRear) dome = full;
  else if (q > c.domeFrom) {
    const x = c.domeHalf * Math.sqrt(1 - ((q - c.domeFrom) / (c.domeRear - c.domeFrom)) ** 2);
    dome = Math.max(browTop, arcWhere(pts, acc, 0, x, shoulder));
  }
  return [0, Math.min(grey, sill), sill, head, browTop, dome, full];
}

/**
 * Canopy and nose from the start of the ramp to the face (q = 0); the face
 * itself is the caller's. Returns z where the ramp starts.
 */
export function addCanopy(parts: Parts, ring: BandRing, zTip: number, zOf: FaceZ, edges: FaceEdges): number {
  const half = ring.pts.slice(1, ring.crown + 1);
  const shoulder = ring.shoulderRight - 1;
  const fillet = ring.filletRight - 1;
  const qs = new Set<number>();
  const rampSteps = 24;
  for (let i = 0; i < rampSteps; i++) qs.add(FROM - (E259_CANOPY_RAMP_M * i) / rampSteps);
  for (let q = FROM - E259_CANOPY_RAMP_M; q > NOSE + 1e-6; q -= 0.1) qs.add(q);
  for (let i = 0; i <= 16; i++) qs.add(NOSE * (1 - i / 16));
  qs.add(CANOPY.divider - CANOPY.dividerHalf);
  qs.add(CANOPY.divider + CANOPY.dividerHalf);
  const list = [...qs].sort((a, b) => b - a);
  const rings: PaintRing[] = list.map((q) => {
    const pts = canopyRing(half, q, zTip, zOf);
    return { pts, cuts: cuts(pts, q, shoulder, fillet, edges) };
  });
  paintedLoft(parts, rings, (band, k) => {
    const q = (list[k]! + list[k + 1]!) / 2;
    if (band === 2 && Math.abs(q - CANOPY.divider) < CANOPY.dividerHalf) return 'black';
    return BAND_MATERIAL[band]!;
  });
  return zTip - FROM;
}
