/**
 * Front end of the E259 cab cars after photos (Wikimedia Commons: fronts of
 * Ne003, Ne007, Ne018; side of クロE259-1): high cab. A centre column about
 * 1.3 m wide holds the gangway door (silver since the 2023 renewal, ja) and
 * above it the windscreen under a dark visor; white rounded shoulders either
 * side carry the upright oval headlights; the cab side windows wrap round
 * the upper corners. Under the face: white bumper blocks, a black recess
 * with the coupler, a dark lip. PLACEHOLDER(e259-front): proportions
 * estimated from the photos.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { E259_NOSE_LENGTH_M } from '../../../src/sim/e259.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import { boxFromTo } from '../shapes.ts';
import { addCoupler } from '../underfloor.ts';
import { planRect, plinth } from './plinth.ts';
import { type BandRing, type BodyRing, loftBands } from './section.ts';

/** Height where the face starts to lean back, and the lean of shoulders and centre column. */
const LEAN_FOOT_M = 2.95;
const SHOULDER_LEAN = 1.15;
const CENTRE_EXTRA_LEAN = 0.45;
/** Plan: rounded corners of the face, slight bulge. */
const CORNER_R_M = 0.62;
const BULGE_M = 0.05;
const COLUMN_HALF_M = 0.66;
const WINDSCREEN_M: [number, number] = [2.99, 3.5];
const HEADLIGHT = { x: 0.9, y: 2.2, halfW: 0.11, halfH: 0.3 };
const RINGS = 14;
/** How much narrower the top of the face is than the body (fraction of the half width). */
const SHOULDER_PINCH = 0.13;

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** How far the face lies behind the nose tip at (x, y). */
function setback(x: number, y: number, w: number): number {
  const ax = Math.abs(x);
  const over = Math.max(0, ax - (w - CORNER_R_M));
  const plan = CORNER_R_M - Math.sqrt(Math.max(0, CORNER_R_M ** 2 - over ** 2)) + BULGE_M * (x / w) ** 2;
  const rise = Math.max(0, y - LEAN_FOOT_M);
  const centre = 1 - smoothstep(COLUMN_HALF_M - 0.04, COLUMN_HALF_M + 0.14, ax);
  const lower = y < LEAN_FOOT_M ? 0.03 * (LEAN_FOOT_M - y) : 0;
  return plan + lower + rise * (SHOULDER_LEAN + CENTRE_EXTRA_LEAN * centre);
}

/** Surface patch over the face: rows of heights, columns from x0(y) to x1(y), `lift` m in front of it. */
function facePatch(
  ys: number[],
  x0: (y: number) => number,
  x1: (y: number) => number,
  cols: number,
  zOf: (x: number, y: number) => number,
  lift = 0,
): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  ys.forEach((y, j) => {
    for (let i = 0; i <= cols; i++) {
      const x = x0(y) + ((x1(y) - x0(y)) * i) / cols;
      pos.push(x, y, zOf(x, y) + lift);
      if (i < cols && j < ys.length - 1) {
        const a = j * (cols + 1) + i;
        const c = a + cols + 1;
        index.push(a, a + 1, c + 1, a, c + 1, c);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Heights from y0 to y1 with every step ≤ `step`, including the given ones in between. */
function rows(y0: number, y1: number, step: number, extra: number[] = []): number[] {
  const n = Math.max(1, Math.ceil((y1 - y0) / step));
  const ys = Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n);
  return [...new Set([...ys, ...extra.filter((y) => y > y0 && y < y1)])].sort((a, b) => a - b);
}

const at = (x: number) => () => x;

/** An upright ellipse on the face (x0/x1 as functions of y). */
function ellipse(parts: Parts, material: MaterialName, xc: number, yc: number, a: number, b: number, zOf: (x: number, y: number) => number, lift: number): void {
  const half = (y: number) => a * Math.sqrt(Math.max(0, 1 - ((y - yc) / b) ** 2));
  parts.add(material, facePatch(rows(yc - b, yc + b, 0.03), (y) => xc - half(y), (y) => xc + half(y), 6, zOf, lift));
}

/**
 * Nose from the straight body at zBody to the tip at zTip (cab end at +z),
 * front coupler to zCoupler. The roof over the cab is white.
 */
export function addNose(parts: Parts, ring: BandRing, zBody: number, zTip: number, zCoupler: number): void {
  const s = ring.section;
  const w = s.halfWidth;
  const zFace = (x: number, y: number) => zTip - setback(x, y, w);
  const rings: BodyRing[] = [];
  for (let k = 0; k <= RINGS; k++) {
    const t = k / RINGS;
    // Ease into the face so the sides and roof curve round into it.
    const e = 1 - (1 - t) ** 2;
    // The upper shoulders draw in towards the face (narrower cab roof, photos).
    const pts = ring.pts.map(([x, y]): [number, number] => [x * (1 - t * t * (0.025 + SHOULDER_PINCH * smoothstep(2.7, 3.6, y))), y]);
    rings.push({ pts, z: pts.map(([x, y]) => zBody + e * (zFace(x, y) - zBody)) });
  }
  loftBands(parts, ring, rings, 'nexWhite');

  // Face: the right half of the last ring gives its width at each height.
  const last = rings.at(-1)!.pts;
  const half = last.slice(1, Math.floor(last.length / 2) + 1).filter(([x]) => x >= 0);
  const hw = (y: number): number => {
    for (let i = 1; i < half.length; i++) {
      const [xa, ya] = half[i - 1]!;
      const [xb, yb] = half[i]!;
      if (y <= yb) return yb === ya ? xb : xa + ((xb - xa) * (y - ya)) / (yb - ya);
    }
    return 0;
  };
  const yBottom = half[0]![1];
  const yTop = half.at(-1)![1];
  parts.add('nexWhite', facePatch(rows(yBottom, yTop, 0.05, half.map(([, y]) => y)), (y) => -hw(y), hw, 56, zFace));

  // Centre column: gangway door (with a dark seam), windscreen, visor above it.
  const c = COLUMN_HALF_M;
  const [w0, w1] = WINDSCREEN_M;
  parts.add('black', facePatch(rows(yBottom, w0 - 0.02, 0.1), at(-c - 0.03), at(c + 0.03), 8, zFace, 0.008));
  parts.add('stainless', facePatch(rows(yBottom, w0 - 0.06, 0.1), at(-c + 0.02), at(c - 0.02), 8, zFace, 0.02));
  parts.add('black', facePatch(rows(w0 - 0.02, w1, 0.06), at(-c), at(c), 8, zFace, 0.006));
  parts.add('glass', facePatch(rows(w0 + 0.03, w1 - 0.04, 0.06), at(-c + 0.05), at(c - 0.05), 8, zFace, 0.012));
  const visorTop = Math.min(yTop - 0.02, w1 + 0.14);
  parts.add('underfloor', facePatch(rows(w1, visorTop, 0.05), (y) => -Math.min(c, hw(y)), (y) => Math.min(c, hw(y)), 8, zFace, 0.006));
  for (const side of [1, -1]) {
    // Cab side windows round the upper corners.
    const inner = (_y: number) => side * (c + 0.2);
    const outer = (y: number) => side * (hw(y) - 0.02);
    const [a, b] = side > 0 ? [inner, outer] : [outer, inner];
    parts.add('glass', facePatch(rows(2.86, 3.38, 0.04), a, b, 10, zFace, 0.008));
    // Headlight: black housing, lamp inside.
    const h = HEADLIGHT;
    ellipse(parts, 'black', side * h.x, h.y, h.halfW + 0.025, h.halfH + 0.03, zFace, 0.008);
    ellipse(parts, 'lamp', side * h.x, h.y - 0.04, h.halfW - 0.02, h.halfH - 0.08, zFace, 0.016);
  }

  // Under the face: black recess with the coupler, white bumper blocks, dark lip.
  const zLow = zTip - setback(0, s.bottom, w);
  parts.add('black', boxFromTo(-c, 0.42, zLow - 0.55, c, s.bottom + 0.01, zLow - 0.18));
  for (const side of [1, -1]) {
    const [x0, x1] = side > 0 ? [c, w - 0.1] : [-(w - 0.1), -c];
    const round = side > 0 ? [2] : [3];
    parts.add('nexWhite', plinth(planRect(x0, x1, zLow - 0.9, zLow + 0.12, 0.3, round), 0.42, s.bottom + 0.01));
  }
  parts.add('bogie', plinth(planRect(-w + 0.05, w - 0.05, zLow - 1.0, zLow + 0.2, 0.45, [2, 3]), 0.16, 0.42));
  addCoupler(parts, zLow - 0.6, zCoupler);
}

export const NOSE_LENGTH_M = E259_NOSE_LENGTH_M;
