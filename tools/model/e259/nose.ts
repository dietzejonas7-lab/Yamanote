/**
 * Front end of the E259 cab cars (high cab with a gangway door for running
 * as a 12-car train, ja): the body tapers over E259_NOSE_LENGTH_M into a
 * front face whose lower part is near-vertical and whose windscreen leans
 * back; the gangway door sits in the middle (silver since the 2023
 * renewal, ja), set in the face. PLACEHOLDER(e259-front): every proportion of the nose is
 * drawn from memory of photos and waits for the mod screenshots.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { E259_BAND_BOTTOM_M, E259_NOSE_LENGTH_M } from '../../../src/sim/e259.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { boxFromTo } from '../shapes.ts';
import { addCoupler } from '../underfloor.ts';
import { type BandRing, type BodyRing, loftBands } from './section.ts';

/** Windscreen foot and lean (from vertical). */
const SCREEN_FOOT_M = 2.02;
const SCREEN_LEAN = Math.tan((28 * Math.PI) / 180);
/** Lower face: slight lean, and how far the outer corners sit back (plan view). */
const LOWER_LEAN = 0.05;
const PLAN_SETBACK_M = 0.45;
/** Towards the face the sides pull in and the roof drops a little. */
const PINCH = 0.06;
const ROOF_DROP_M = 0.14;
const RINGS = 10;
const GANGWAY_HALF_M = 0.4;
const GANGWAY_TOP_M = 3.22;
const GANGWAY_BOTTOM_M = 1.12;

/** How far the face lies behind the nose tip at (x, y). */
function setback(x: number, y: number, halfWidth: number): number {
  const lean = y < SCREEN_FOOT_M ? LOWER_LEAN * (SCREEN_FOOT_M - y) : SCREEN_LEAN * (y - SCREEN_FOOT_M);
  return lean + PLAN_SETBACK_M * (x / halfWidth) ** 2;
}

function shape([x, y]: Pt, t: number, crown: number): Pt {
  const k = t * t;
  const drop = y > SCREEN_FOOT_M ? (ROOF_DROP_M * k * (y - SCREEN_FOOT_M)) / (crown - SCREEN_FOOT_M) : 0;
  return [x * (1 - PINCH * k), y - drop];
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

/**
 * Nose from the straight body at zBody to the tip at zTip (zTip > zBody: the
 * cab end is +z), with front coupler at zCoupler.
 */
export function addNose(parts: Parts, ring: BandRing, zBody: number, zTip: number, zCoupler: number): void {
  const s = ring.section;
  const crown = s.heightAt(0);
  const w = s.halfWidth;
  const zFace = (x: number, y: number) => zTip - setback(x, y, w);
  const rings: BodyRing[] = [];
  for (let k = 0; k <= RINGS; k++) {
    const t = k / RINGS;
    const pts = ring.pts.map((p) => shape(p, t, crown));
    rings.push({ pts, z: pts.map(([x, y]) => zBody + t * (zFace(x, y) - zBody)) });
  }
  loftBands(parts, ring, rings);

  // Front face: the right half of the last ring gives its width at each height.
  const last = rings.at(-1)!.pts;
  const half = last.slice(1, Math.floor(last.length / 2) + 1).filter(([x]) => x >= 0);
  const halfWidthAt = (y: number): number => {
    for (let i = 1; i < half.length; i++) {
      const [xa, ya] = half[i - 1]!;
      const [xb, yb] = half[i]!;
      if (y <= yb) return yb === ya ? xb : xa + ((xb - xa) * (y - ya)) / (yb - ya);
    }
    return 0;
  };
  const yBottom = half[0]![1];
  const yShoulder = last[ring.shoulderRight]![1];
  const yTop = half.at(-1)![1];
  const ys = rows(yBottom, yTop, 0.12, half.map(([, y]) => y));
  const bands: [MaterialName, number, number][] = [
    ['nexWhite', yBottom, E259_BAND_BOTTOM_M],
    ['black', E259_BAND_BOTTOM_M, yShoulder],
    ['nexRed', yShoulder, yTop],
  ];
  for (const [material, y0, y1] of bands) {
    const band = ys.filter((y) => y >= y0 - 1e-9 && y <= y1 + 1e-9);
    parts.add(material, facePatch(band, (y) => -halfWidthAt(y), halfWidthAt, 18, zFace));
  }

  // Windscreen either side of the gangway door, and the lamps under it.
  const screen = rows(SCREEN_FOOT_M + 0.04, yShoulder - 0.12, 0.12);
  for (const side of [1, -1]) {
    const inner = (_y: number) => side * (GANGWAY_HALF_M + 0.06);
    const outer = (y: number) => side * (halfWidthAt(y) - 0.14);
    const [a, b] = side > 0 ? [inner, outer] : [outer, inner];
    parts.add('glass', facePatch(screen, a, b, 8, zFace, 0.012));
    const lampRows = rows(1.7, 1.86, 0.08);
    const lx = (x: number) => (_y: number) => side * x;
    const [h0, h1] = side > 0 ? [lx(0.62), lx(1.0)] : [lx(-1.0), lx(-0.62)];
    parts.add('lamp', facePatch(lampRows, h0, h1, 4, zFace, 0.012));
    const [t0, t1] = side > 0 ? [lx(1.03), lx(1.2)] : [lx(-1.2), lx(-1.03)];
    parts.add('tailLamp', facePatch(lampRows, t0, t1, 2, zFace, 0.012));
  }

  // Gangway door in the face, with a dark frame around it.
  const door = rows(GANGWAY_BOTTOM_M, GANGWAY_TOP_M, 0.1);
  const frame = rows(GANGWAY_BOTTOM_M - 0.04, GANGWAY_TOP_M + 0.04, 0.1);
  const at = (x: number) => () => x;
  parts.add('black', facePatch(frame, at(-GANGWAY_HALF_M - 0.04), at(GANGWAY_HALF_M + 0.04), 6, zFace, 0.016));
  parts.add('stainless', facePatch(door, at(-GANGWAY_HALF_M), at(GANGWAY_HALF_M), 6, zFace, 0.022));
  // Skirt under the front and the coupler through it.
  parts.add('underfloor', boxFromTo(-1.3, 0.36, zTip - 1.7, 1.3, s.bottom + 0.01, zTip - 0.35));
  addCoupler(parts, zTip - 0.6, zCoupler);
}

export const NOSE_LENGTH_M = E259_NOSE_LENGTH_M;
