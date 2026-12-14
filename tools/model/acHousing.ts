/**
 * Housing of the roof air-conditioning unit: the rounded cross-section of
 * the fan part and of the slightly larger cover, and their rounded, ribbed
 * ends. Sizes in src/sim/e235Equipment.ts (TF3 mod ≈).
 */
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three';
import * as E from '../../src/sim/e235Equipment.ts';
import { cap, loft } from './loft.ts';
import type { Pt } from './profile.ts';

/** Ribs end this far inside the outline of the sloping end. */
const RIB_INSET_M = 0.08;
const RIB_WIDTH_M = 0.022;

/** Top of the fan part: the cover stands proud of it. */
export const FAN_TOP_M = E.AC_TOP_M - E.AC_COVER_PROUD_M;

/**
 * Closed section, counter-clockwise from the bottom left: foot, low side
 * walls up to AC_SIDE_TOP_M, quarter ellipses up to the flat top.
 */
function roundedSection(foot: number, w: number, top: number): Pt[] {
  const e = E.AC_TOP_CORNER_M;
  const rise = top - E.AC_SIDE_TOP_M;
  const right: Pt[] = [];
  for (let i = 0; i <= E.AC_TOP_CORNER_STEPS; i++) {
    const a = (i / E.AC_TOP_CORNER_STEPS) * (Math.PI / 2);
    right.push([w - e + e * Math.cos(a), E.AC_SIDE_TOP_M + rise * Math.sin(a)]);
  }
  const left = right.map(([x, y]): Pt => [-x, y]).reverse();
  return [[-w, foot], [w, foot], ...right, ...left];
}

/** Fan part. */
export function fanSection(foot: number): Pt[] {
  return roundedSection(foot, E.AC_WIDTH_M / 2, FAN_TOP_M);
}

/** Cover: the same shape, a little larger. */
export function coverSection(foot: number): Pt[] {
  return roundedSection(foot, E.AC_WIDTH_M / 2 + E.AC_COVER_PROUD_M, E.AC_TOP_M);
}

/** Rounded top edge on the +x side of a section, from the side wall up to the flat top. */
export function topCornerRight(sec: Pt[]): Pt[] {
  return sec.slice(2, 3 + E.AC_TOP_CORNER_STEPS);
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
 * A part of the housing from z0 to z1 with a rounded, ribbed end at z0
 * (dir 1, facing back) or at z1 (dir −1, facing forward). Above the side
 * wall every horizontal cut through the end is a straight line across; seen
 * from the side the end is a quarter ellipse (steep at the wall, flat at the
 * top) with the horizontal run AC_END_SLOPE_M.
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

/** Angle on the quarter ellipse of the end at height y (0 at the wall top, π/2 at the top). */
function endAngle(p: HousingPart, y: number): number {
  const t = Math.min(1, Math.max(0, (y - E.AC_SIDE_TOP_M) / (top(p.sec) - E.AC_SIDE_TOP_M)));
  return Math.asin(t);
}

/** z of the end surface at height y. */
export function endZ(p: HousingPart, y: number): number {
  const zEnd = p.dir > 0 ? p.z0 : p.z1;
  return zEnd + p.dir * E.AC_END_SLOPE_M * (1 - Math.cos(endAngle(p, y)));
}

/** Shell of the part (sides and top) up to the end. */
export function housingShell(p: HousingPart): BufferGeometry {
  const skew = p.sec.map(([, y]) => endZ(p, y));
  return p.dir > 0 ? loft([{ pts: p.sec, z: skew }, { pts: p.sec, z: p.z1 }]) : loft([{ pts: p.sec, z: p.z0 }, { pts: p.sec, z: skew }]);
}

/**
 * The end: upright face of the side wall and the rounded face above it,
 * in strips between the heights of the points of the rounded top edge.
 */
export function housingEnd(p: HousingPart): BufferGeometry[] {
  const zEnd = p.dir > 0 ? p.z0 : p.z1;
  const facing = p.dir > 0 ? -1 : 1;
  const wall = p.sec.filter(([, y]) => y <= E.AC_SIDE_TOP_M);
  const pos: number[] = [];
  for (const [x, y] of topCornerRight(p.sec)) {
    const z = endZ(p, y);
    pos.push(-x, y, z, x, y, z);
  }
  const index: number[] = [];
  for (let j = 0; j + 1 < pos.length / 6; j++) {
    const [l0, r0, l1, r1] = [2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 3];
    index.push(...(facing > 0 ? [l0, r0, r1, l0, r1, l1] : [l0, r1, r0, l0, l1, r1]));
  }
  const face = new BufferGeometry();
  face.setAttribute('position', new Float32BufferAttribute(pos, 3));
  face.setIndex(index);
  face.computeVertexNormals();
  return [cap(wall, zEnd, facing), face];
}

/** Horizontal ribs lying on the rounded end, evenly spaced in height. */
export function endRibs(p: HousingPart): BufferGeometry[] {
  const rise = top(p.sec) - E.AC_SIDE_TOP_M;
  const run = E.AC_END_SLOPE_M;
  const xAxis = new Vector3(1, 0, 0);
  const ribs: BufferGeometry[] = [];
  for (let k = 1; k <= E.AC_END_RIBS; k++) {
    const y = E.AC_SIDE_TOP_M + (rise * k) / (E.AC_END_RIBS + 1);
    const a = endAngle(p, y);
    // Outward normal of the end at this height: away from the unit at the wall, up at the top.
    const n = new Vector3(0, run * Math.sin(a), -p.dir * rise * Math.cos(a)).normalize();
    const basis = new Matrix4().makeBasis(xAxis, n, xAxis.clone().cross(n));
    const half = halfWidthAt(p.sec, y) - RIB_INSET_M;
    const g = new BoxGeometry(2 * half, E.AC_RIB_HEIGHT_M, RIB_WIDTH_M);
    g.applyMatrix4(basis);
    const c = new Vector3(0, y, endZ(p, y)).addScaledVector(n, E.AC_RIB_HEIGHT_M / 2);
    g.translate(c.x, c.y, c.z);
    ribs.push(g);
  }
  return ribs;
}
