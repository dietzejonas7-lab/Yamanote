/**
 * Skirt of the E259 cab cars (2023 colours), shapes after the mod
 * screenshots, heights after photos (Wikimedia Commons, Ne007 near Sakura):
 * white bumper pods either side of the coupler opening, under them a black
 * band over a white lip across the whole width. The fronts lean forward
 * towards the bottom; round the corners every edge rises, so from the front
 * the band reads as a wide U, and along the sides the skirt runs out in a
 * wedge under the body.
 * PLACEHOLDER(e259-front): heights measured on the photos (≈).
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import { FACE, smoothstep } from './face.ts';

export const SKIRT = {
  /** Heights at the front: lip bottom, band bottom, band top (= pod bottom), pod top; the body bottom over it. */
  lip: 0.18,
  band: 0.26,
  pod: 0.42,
  top: 0.9,
  body: 0.95,
  /** Pods start this far out: the coupler opening between them. */
  podInner: 0.6,
  /** Half-width of the skirt and its plan corner (tighter than the face's, so the pods stand out at the corners). */
  half: 1.36,
  corner: 0.32,
  /** How far forward its bottom leans; run-out along the sides behind the corner. */
  lean: 0.3,
  side: 0.25,
  /** Along the flat front the edges already rise outwards from the pods' inner edge, at this share of the rate round the corner. */
  frontRise: 0.5,
};

type P3 = [number, number, number];
/** A point on the skirt's plan line: position, outward normal, arc from where the corner starts, how far the edges have risen (t). */
interface PlanPt {
  x: number;
  z: number;
  nx: number;
  nz: number;
  s: number;
  t: number;
}

/** Plan of a layer: half-width, corner radius, run-out along the side. */
interface Plan {
  half: number;
  r: number;
  side: number;
}

/** Plan line of one side (sign ±1) from x = xFrom outwards, round the corner and back along the side. */
function planLine(zFront: number, w: number, plan: Plan, xFrom: number, sign: 1 | -1): PlanPt[] {
  const { r, half, side } = plan;
  const cx = half - r;
  const bulge = (x: number) => FACE.bulge * (x / w) ** 2;
  const zc = zFront - bulge(cx);
  const pts: Omit<PlanPt, 't'>[] = [];
  const front = Math.max(1, Math.ceil((cx - xFrom) / 0.1));
  for (let i = 0; i < front; i++) {
    const x = xFrom + ((cx - xFrom) * i) / front;
    pts.push({ x, z: zFront - bulge(x), nx: 0, nz: 1, s: 0 });
  }
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const a = ((Math.PI / 2) * i) / steps;
    pts.push({ x: cx + r * Math.sin(a), z: zc - r * (1 - Math.cos(a)), nx: Math.sin(a), nz: Math.cos(a), s: r * a });
  }
  const arc = (r * Math.PI) / 2;
  for (let i = 1; i <= 4; i++) {
    const d = (side * i) / 4;
    pts.push({ x: half, z: zc - r - d, nx: 1, nz: 0, s: arc + d });
  }
  const flat = SKIRT.frontRise * Math.max(0, cx - SKIRT.podInner);
  return pts.map((p) => {
    const t = p.s > 0 ? flat + p.s : SKIRT.frontRise * Math.max(0, p.x - SKIRT.podInner);
    return { ...p, t, x: sign * p.x, nx: sign * p.nx };
  });
}

/** How far the edges have risen at the rear end of a plan. */
function runOut(plan: Plan): number {
  return SKIRT.frontRise * Math.max(0, plan.half - plan.r - SKIRT.podInner) + (plan.r * Math.PI) / 2 + plan.side;
}

/** Height of an edge that is y0 at the front and rises to the pod top at the rear end. */
function edge(y0: number, t: number, total: number): number {
  return y0 + (SKIRT.top - y0) * Math.min(1, t / total);
}

/** Outer surface point at height y: the front leans forward towards the bottom, the corner straightens it up. */
function outer(p: PlanPt, y: number, arc: number, extra = 0): P3 {
  const sk = SKIRT;
  const lean = (sk.lean * (sk.top - y)) / (sk.top - sk.lip) * (1 - smoothstep(0, arc, p.s)) + extra;
  return [p.x + p.nx * lean, y, p.z + p.nz * lean];
}

/** Quads between rows a[i] and b[i], each wound so that its normal points along hint(i). */
function strip(pos: number[], index: number[], a: P3[], b: P3[], hint: (i: number) => P3): void {
  const base = pos.length / 3;
  for (const p of [...a, ...b]) pos.push(...p);
  const n = a.length;
  for (let i = 0; i + 1 < n; i++) {
    const [p0, p1, q0] = [a[i]!, a[i + 1]!, b[i]!];
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [q0[0] - p0[0], q0[1] - p0[1], q0[2] - p0[2]];
    const c = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const h = hint(i);
    const [i0, i1, j0, j1] = [base + i, base + i + 1, base + n + i, base + n + i + 1];
    if (c[0]! * h[0] + c[1]! * h[1] + c[2]! * h[2] >= 0) index.push(i0, i1, j1, i0, j1, j0);
    else index.push(i0, j1, i1, i0, j0, j1);
  }
}

/**
 * One layer of the skirt on both sides: between the edges that start at
 * y0 and y1 at the front, from x = ±xFrom outwards, `depth` deep. With
 * `cap` the inner end (x = ±xFrom) is closed.
 */
function skirtLayer(zFront: number, w: number, plan: Plan, y0: number, y1: number, xFrom: number, depth: number, cap: boolean, extra = 0): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const arc = (plan.r * Math.PI) / 2;
  const total = runOut(plan);
  for (const sign of [1, -1] as const) {
    const line = planLine(zFront, w, plan, xFrom, sign);
    const lo = line.map((p) => outer(p, edge(y0, p.t, total), arc, extra));
    const hi = line.map((p) => outer(p, edge(y1, p.t, total), arc, extra));
    const back = (row: P3[]) => row.map((q, i): P3 => [q[0] - line[i]!.nx * depth, q[1], q[2] - line[i]!.nz * depth]);
    const normal = (i: number): P3 => [line[i]!.nx + line[i + 1]!.nx, 0, line[i]!.nz + line[i + 1]!.nz];
    strip(pos, index, lo, hi, normal);
    strip(pos, index, hi, back(hi), () => [0, 1, 0]);
    strip(pos, index, lo, back(lo), () => [0, -1, 0]);
    if (cap) {
      const [l, h] = [lo[0]!, hi[0]!];
      strip(pos, index, [l, h], back([l, h]), () => [-sign, 0, 0]);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The skirt under a face whose foremost line lies at zFront; w = body half-width. */
export function addSkirt(parts: Parts, zFront: number, w: number): void {
  const sk = SKIRT;
  const plan = { half: sk.half, r: sk.corner, side: sk.side };
  const layers: [MaterialName, number, number, number, number, boolean][] = [
    ['nexWhite', sk.lip, sk.band, 0, 0.3, false],
    ['black', sk.band, sk.pod, 0, 0.3, false],
    ['nexWhite', sk.pod, sk.top, sk.podInner, 0.3, true],
  ];
  for (const [material, y0, y1, xFrom, depth, cap] of layers) {
    parts.add(material, skirtLayer(zFront, w, plan, y0, y1, xFrom, depth, cap));
  }
  // Dark joint between the pods and the body, a little behind the face (concentric with its corners).
  const face = { half: sk.half, r: FACE.cornerR - (w - sk.half), side: sk.side };
  parts.add('black', skirtLayer(zFront, w, face, sk.top - 0.03, sk.body, 0, 0.6, false, -0.03));
}
