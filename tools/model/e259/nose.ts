/**
 * Front end of the E259 cab cars, after photos (Wikimedia Commons: fronts
 * of Ne010 and Ne003/Ne007 in the 2023 colours, sides of クロE259-1). High
 * cab: behind the face the roof rises into a dark canopy (top 4.05 m)
 * holding the windscreen and the cab side windows. The face is near-vertical
 * up to the windscreen: a centre panel 1.47 m wide (gangway door, silver
 * since 2023), white cheeks either side with upright headlights. Narrow
 * white pillars rise beside the windscreen; outside them the cab side windows
 * wrap round the corners. Under the face: white bumper blocks either side of
 * the coupler recess, a dark skirt reaching furthest forward.
 * PLACEHOLDER(e259-front): proportions measured on the photos (≈).
 */
import {
  E259_CAB_TOP_M,
  E259_CANOPY_FROM_TIP_M,
  E259_CANOPY_RAMP_M,
  E259_NOSE_LENGTH_M,
  E259_ROOF_TOP_M,
} from '../../../src/sim/e259.ts';
import { COUPLER_HEIGHT_M } from '../../../src/sim/e235Front.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { boxFromTo } from '../shapes.ts';
import { addCoupler } from '../underfloor.ts';
import { at, blob, type FaceZ, facePatch, rows } from './facePatch.ts';
import { planRect, plinth } from './plinth.ts';
import { type BandRing, type BodyRing, loftBands } from './section.ts';

const FACE = {
  /** Plan: the corners round off from the panel edge to the side. */
  cornerR: 0.75,
  bulge: 0.06,
  /** Windscreen foot; above it the face leans back and curves over into the canopy. */
  screenFoot: 3.38,
  screenTop: 3.97,
  leanLinear: 0.5,
  leanCurve: 1.0,
  /** Centre panel (gangway door). */
  panelHalf: 0.735,
  panelBottom: 1.1,
  /** White pillar beside the windscreen; the windscreen widens upwards. */
  pillar: 0.14,
  screenSpread: 0.15,
  /** Lower edge of the cab side windows at the pillar. */
  sideSill: 3.18,
};
/** Housing (rounded rectangle) and its two lamps, small above, large below. */
const HEADLIGHT = { x: 1.0, y: 2.47, halfW: 0.115, halfH: 0.345 };
const BUMPER = { top: 1.02, bottom: 0.62, reach: 0.24 };
const SKIRT = { top: 0.66, bottom: 0.3, reach: 0.42, edge: 0.07 };
const RINGS = 14;
/** The face stands this far behind the end of the body length; bumpers and skirt reach out to it. */
const FACE_BACK_M = 0.25;

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** How far the face lies behind the nose tip at (x, y). */
function setback(x: number, y: number, w: number): number {
  const over = Math.max(0, Math.abs(x) - (w - FACE.cornerR));
  const plan = FACE.cornerR - Math.sqrt(Math.max(0, FACE.cornerR ** 2 - over ** 2)) + FACE.bulge * (x / w) ** 2;
  const rise = Math.max(0, y - FACE.screenFoot);
  return plan + FACE.leanLinear * rise + FACE.leanCurve * rise * rise;
}

/** The body ring raised into the canopy by `k` (0 body, 1 full canopy). */
function raised(pts: Pt[], k: number): Pt[] {
  const lift = (E259_CAB_TOP_M - E259_ROOF_TOP_M) * k;
  return pts.map(([x, y]): Pt => [x, y + lift * smoothstep(3.0, E259_ROOF_TOP_M, y)]);
}

/** Half-width of a ring at height y, from its right side (x ≥ 0) going up. */
function halfWidth(pts: Pt[]): (y: number) => number {
  const half = pts.slice(1, Math.floor(pts.length / 2) + 1).filter(([x]) => x >= 0);
  return (y) => {
    for (let i = 1; i < half.length; i++) {
      const [xa, ya] = half[i - 1]!;
      const [xb, yb] = half[i]!;
      if (y <= yb) return yb === ya ? xb : xa + ((xb - xa) * (y - ya)) / (yb - ya);
    }
    return 0;
  };
}

/** Paint of the face from the windscreen foot region up: windscreen, pillars, cab side windows. */
function addUpperFace(parts: Parts, ys: number[], hw: (y: number) => number, ySide: number, zFace: FaceZ): void {
  const f = FACE;
  const inner = (y: number) => Math.min(hw(y), f.panelHalf + 0.03 + f.screenSpread * Math.max(0, y - f.screenFoot));
  const pillar = (y: number) => Math.min(hw(y), inner(y) + f.pillar);
  // The side window's sill rises from the pillar to the canopy's lower edge at the face edge.
  const sill = (y: number) => pillar(y) + (hw(y) - pillar(y)) * Math.min(1, Math.max(0, (y - f.sideSill) / Math.max(0.01, ySide - f.sideSill)));
  const upper = ys.filter((y) => y >= f.sideSill);
  // Right side, then mirrored (bounds swapped so that the patches keep facing forward).
  const band = (material: MaterialName, a: (y: number) => number, b: (y: number) => number, cols: number) => {
    parts.add(material, facePatch(upper, a, b, cols, zFace));
    parts.add(material, facePatch(upper, (y) => -b(y), (y) => -a(y), cols, zFace));
  };
  band('nexWhite', inner, pillar, 4);
  band('glass', pillar, sill, 10);
  band('nexWhite', sill, hw, 10);
  const mid = (y: number) => -inner(y);
  parts.add('nexWhite', facePatch(upper.filter((y) => y <= f.screenFoot), mid, inner, 20, zFace));
  parts.add('nexDark', facePatch(upper.filter((y) => y >= f.screenFoot), mid, inner, 40, zFace));
  // Windscreen: two panes on a black frame, three wipers parked at the foot.
  const glass = (y: number) => inner(y) - 0.05;
  const screen = rows(f.screenFoot + 0.04, f.screenTop, 0.03);
  parts.add('black', facePatch(rows(f.screenFoot, f.screenTop + 0.03, 0.03), (y) => -inner(y), inner, 30, zFace, 0.006));
  parts.add('glass', facePatch(screen, (y) => -glass(y), glass, 30, zFace, 0.012));
  parts.add('black', facePatch(screen, at(-0.012), at(0.012), 1, zFace, 0.018));
  for (const [a, b] of [
    [-0.64, -0.26],
    [-0.19, 0.19],
    [0.26, 0.64],
  ] as const) {
    parts.add('black', facePatch(rows(f.screenFoot + 0.06, f.screenFoot + 0.085, 0.03), at(a), at(b), 6, zFace, 0.03));
  }
}

/**
 * Cab from zFrom (the canopy starts rising) to the nose tip at zTip (cab end
 * at +z), front coupler to zCoupler. The roof up to zFrom is the caller's.
 */
export function addNose(parts: Parts, ring: BandRing, zTip: number, zCoupler: number): number {
  const w = ring.section.halfWidth;
  const zFrom = zTip - E259_CANOPY_FROM_TIP_M;
  const zFull = zFrom + E259_CANOPY_RAMP_M;
  const zNose = zTip - E259_NOSE_LENGTH_M;
  // Canopy: the roof rises over the ramp, then runs level to the nose.
  const ramp: BodyRing[] = [];
  for (let k = 0; k <= 8; k++) {
    const t = k / 8;
    ramp.push({ pts: raised(ring.pts, smoothstep(0, 1, t)), z: zFrom + t * (zFull - zFrom) });
  }
  ramp.push({ pts: raised(ring.pts, 1), z: zNose });
  loftBands(parts, ring, ramp, 'nexDark');

  // Nose: ease the raised ring into the face.
  const top = raised(ring.pts, 1);
  const zFace: FaceZ = (x, y) => zTip - FACE_BACK_M - setback(x, y, w);
  const rings: BodyRing[] = [];
  for (let k = 0; k <= RINGS; k++) {
    const t = k / RINGS;
    const e = 1 - (1 - t) ** 2;
    const pts = top.map(([x, y]): Pt => [x * (1 - t * t * (0.02 + 0.07 * smoothstep(3.3, 4.0, y))), y]);
    rings.push({ pts, z: pts.map(([x, y]) => zNose + e * (zFace(x, y) - zNose)) });
  }
  loftBands(parts, ring, rings, 'nexDark');

  // Face: the last ring gives its width at each height.
  const last = rings.at(-1)!.pts;
  const hw = halfWidth(last);
  const yBottom = last[1]![1];
  const yTop = Math.max(...last.map(([, y]) => y));
  const ySide = last[ring.shoulderRight]![1];
  const ys = rows(yBottom, yTop, 0.04, [...last.map(([, y]) => y), FACE.screenFoot, FACE.sideSill]);
  parts.add('nexWhite', facePatch(ys.filter((y) => y <= FACE.sideSill), (y) => -hw(y), hw, 56, zFace));
  addUpperFace(parts, ys, hw, ySide, zFace);

  // Centre panel (gangway door): dark seam round it and down its middle, dark below it.
  const p = FACE.panelHalf;
  parts.add('black', facePatch(rows(yBottom, FACE.panelBottom, 0.05), at(-p), at(p), 10, zFace, 0.006));
  parts.add('black', facePatch(rows(FACE.panelBottom - 0.03, FACE.screenFoot, 0.1), at(-p - 0.015), at(p + 0.015), 10, zFace, 0.008));
  parts.add('stainless', facePatch(rows(FACE.panelBottom, FACE.screenFoot - 0.03, 0.1), at(-p + 0.005), at(p - 0.005), 12, zFace, 0.02));
  parts.add('black', facePatch(rows(FACE.panelBottom, FACE.screenFoot - 0.03, 0.2), at(-0.006), at(0.006), 1, zFace, 0.026));
  // Headlights: black housing, a small lamp above a large one.
  for (const side of [1, -1]) {
    const h = HEADLIGHT;
    const x = side * h.x;
    blob(parts, 'black', x, h.y, h.halfW, h.halfH, zFace, 0.008, 3);
    blob(parts, 'lamp', x, h.y - 0.03, 0.085, 0.085, zFace, 0.016);
    blob(parts, 'lamp', x, h.y + 0.2, 0.045, 0.045, zFace, 0.016);
  }

  // Under the face: coupler recess, white bumper blocks, dark skirt with a light edge.
  const zLow = zFace(0, 1.0);
  parts.add('black', boxFromTo(-p, SKIRT.top, zLow - 0.55, p, BUMPER.top, zLow - 0.02));
  for (const side of [1, -1]) {
    const [x0, x1] = side > 0 ? [p + 0.03, w - 0.08] : [-(w - 0.08), -p - 0.03];
    parts.add('nexWhite', plinth(planRect(x0, x1, zLow - 1.0, zLow + BUMPER.reach, 0.3, side > 0 ? [2] : [3]), BUMPER.bottom, BUMPER.top));
  }
  const s = SKIRT;
  parts.add('bogie', plinth(planRect(-w + 0.04, w - 0.04, zLow - 1.3, zLow + s.reach, 0.7, [2, 3]), s.bottom + s.edge, s.top));
  parts.add('stainless', plinth(planRect(-w + 0.03, w - 0.03, zLow - 1.3, zLow + s.reach + 0.01, 0.7, [2, 3]), s.bottom, s.bottom + s.edge));
  addCoupler(parts, zLow - 0.6, zCoupler);
  // Electric coupler under the coupler head.
  const yE = COUPLER_HEIGHT_M - 0.18;
  parts.add('stainless', boxFromTo(-0.2, yE - 0.07, zCoupler - 0.22, 0.2, yE + 0.07, zCoupler - 0.05));
  return zFrom;
}
