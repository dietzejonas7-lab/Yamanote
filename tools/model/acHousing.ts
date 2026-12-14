/**
 * Housing of the roof air-conditioning unit: the cross-sections of the fan
 * part (flat top, straight sloping sides) and of the cover (rounded top
 * edges), and their ribbed ends, where an inclined plane cuts the section
 * back down to the top of the low side wall. Sizes in
 * src/sim/e235Equipment.ts (TF3 mod ≈).
 */
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';
import * as E from '../../src/sim/e235Equipment.ts';
import { cap, flipFaces, loft } from './loft.ts';
import type { Pt } from './profile.ts';

const COVER_STEPS = 6;
/** Ribs end this far inside the outline of the sloping end. */
const RIB_INSET_M = 0.08;
const RIB_WIDTH_M = 0.022;
/** The ledge rises a little, so the outline of the sloping end stays a simple polygon. */
const LEDGE_RISE_M = 0.005;

/** Top of the fan part: the cover stands proud of it. */
export const FAN_TOP_M = E.AC_TOP_M - E.AC_COVER_PROUD_M;

/** Closed section, counter-clockwise from the bottom left, from the right half above the wall. */
function mirrored(foot: number, w: number, right: Pt[]): Pt[] {
  const left = right.map(([x, y]): Pt => [-x, y]).reverse();
  return [[-w, foot], [w, foot], ...right, ...left];
}

/** Fan part: low wall, ledge, straight slope up to the flat top. */
export function fanSection(foot: number): Pt[] {
  const w = E.AC_WIDTH_M / 2;
  return mirrored(foot, w, [
    [w, E.AC_SIDE_TOP_M],
    [w - E.AC_LEDGE_M, E.AC_SIDE_TOP_M + LEDGE_RISE_M],
    [E.AC_TOP_HALF_WIDTH_M, FAN_TOP_M],
  ]);
}

/** Cover: low wall, then a quarter ellipse up to the flat top; a little wider than the fan part. */
export function coverSection(foot: number): Pt[] {
  const w = E.AC_WIDTH_M / 2 + E.AC_COVER_PROUD_M;
  const e = E.AC_COVER_CORNER_M;
  const rise = E.AC_TOP_M - E.AC_SIDE_TOP_M;
  const right: Pt[] = [];
  for (let i = 0; i <= COVER_STEPS; i++) {
    const a = (i / COVER_STEPS) * (Math.PI / 2);
    right.push([w - e + e * Math.cos(a), E.AC_SIDE_TOP_M + rise * Math.sin(a)]);
  }
  return mirrored(foot, w, right);
}

/** Half width of a section at height y (widest crossing). */
export function halfWidthAt(sec: Pt[], y: number): number {
  let best = 0;
  for (let i = 0; i < sec.length; i++) {
    const [ax, ay] = sec[i]!;
    const [bx, by] = sec[(i + 1) % sec.length]!;
    if (ay === by || (ay - y) * (by - y) > 0) continue;
    best = Math.max(best, ax + ((y - ay) * (bx - ax)) / (by - ay));
  }
  return best;
}

/**
 * A part of the housing from z0 to z1 with a sloping end at z0 (dir 1,
 * facing back) or at z1 (dir −1, facing forward). Above the side wall the
 * end is the plane z = zEnd + dir · run · (y − wall top) / rise.
 */
export interface HousingPart {
  sec: Pt[];
  z0: number;
  z1: number;
  dir: 1 | -1;
}

function top(sec: Pt[]): number {
  return Math.max(...sec.map(([, y]) => y));
}

/** z of the sloping end plane at height y. */
export function endPlaneZ(p: HousingPart, y: number): number {
  const zEnd = p.dir > 0 ? p.z0 : p.z1;
  const t = Math.min(1, Math.max(0, (y - E.AC_SIDE_TOP_M) / (top(p.sec) - E.AC_SIDE_TOP_M)));
  return zEnd + p.dir * E.AC_END_SLOPE_M * t;
}

/** Shell of the part (sides and top) up to the sloping end. */
export function housingShell(p: HousingPart): BufferGeometry {
  const skew = p.sec.map(([, y]) => endPlaneZ(p, y));
  return p.dir > 0 ? loft([{ pts: p.sec, z: skew }, { pts: p.sec, z: p.z1 }]) : loft([{ pts: p.sec, z: p.z0 }, { pts: p.sec, z: skew }]);
}

/** The end: upright face of the side wall and the inclined face above it. */
export function housingEnd(p: HousingPart): BufferGeometry[] {
  const zEnd = p.dir > 0 ? p.z0 : p.z1;
  const facing = p.dir > 0 ? -1 : 1;
  const wall = p.sec.filter(([, y]) => y <= E.AC_SIDE_TOP_M);
  const upper = p.sec.filter(([, y]) => y >= E.AC_SIDE_TOP_M);
  const area = (a: number, b: number, c: number) => {
    const [ax, ay] = upper[a]!;
    const [bx, by] = upper[b]!;
    const [cx, cy] = upper[c]!;
    return (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  };
  // Counter-clockwise in (x, y), so the plane faces forward before any flip.
  const tris = ShapeUtils.triangulateShape(upper.map(([x, y]) => new Vector2(x, y)), []).map(([a, b, c]) =>
    area(a!, b!, c!) > 0 ? [a!, b!, c!] : [a!, c!, b!],
  );
  const pos = upper.flatMap(([x, y]) => [x, y, endPlaneZ(p, y)]);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(tris.flat());
  g.computeVertexNormals();
  return [cap(wall, zEnd, facing), facing > 0 ? g : flipFaces(g)];
}

/** Horizontal ribs lying on the inclined end face. */
export function endRibs(p: HousingPart): BufferGeometry[] {
  const rise = top(p.sec) - E.AC_SIDE_TOP_M;
  const run = E.AC_END_SLOPE_M;
  const len = Math.hypot(rise, run);
  // Outward normal of the end plane: up and away from the unit.
  const n = new Vector3(0, run / len, (-p.dir * rise) / len);
  const xAxis = new Vector3(1, 0, 0);
  const basis = new Matrix4().makeBasis(xAxis, n, xAxis.clone().cross(n));
  const ribs: BufferGeometry[] = [];
  for (let k = 1; k <= E.AC_END_RIBS; k++) {
    const y = E.AC_SIDE_TOP_M + (rise * k) / (E.AC_END_RIBS + 1);
    const half = halfWidthAt(p.sec, y) - RIB_INSET_M;
    const g = new BoxGeometry(2 * half, E.AC_RIB_HEIGHT_M, RIB_WIDTH_M);
    g.applyMatrix4(basis);
    const c = new Vector3(0, y, endPlaneZ(p, y)).addScaledVector(n, E.AC_RIB_HEIGHT_M / 2);
    g.translate(c.x, c.y, c.z);
    ribs.push(g);
  }
  return ribs;
}
