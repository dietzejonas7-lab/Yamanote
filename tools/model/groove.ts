/**
 * Groove under the front panel (photo U2; shape as the user describes it
 * from photos U3/U4). The panel ends with rounded lower corners; from there
 * a face slopes inwards and down, and a level step leads straight forward
 * again at the lower edge of the groove. Seen from the front a crescent
 * that runs out at the panel sides.
 */
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import * as F from '../../src/sim/e235Front.ts';
import type { Pt } from './profile.ts';

const CORNER_STEPS = 8;
const FLAT_STEPS = 6;

/** From (-b, bottom + ay) round both lower corners (quarter ellipses) to (b, bottom + ay). */
function lowerEdge(b: number, bottom: number, ax: number, ay: number): Pt[] {
  const pts: Pt[] = [];
  const corner = (cx: number, a0: number): void => {
    for (let i = 0; i <= CORNER_STEPS; i++) {
      const a = a0 + ((Math.PI / 2) * i) / CORNER_STEPS;
      pts.push([cx + ax * Math.cos(a), bottom + ay + ay * Math.sin(a)]);
    }
  };
  corner(-b + ax, Math.PI);
  for (let i = 1; i < FLAT_STEPS; i++) pts.push([-b + ax + (2 * (b - ax) * i) / FLAT_STEPS, bottom]);
  corner(b - ax, 1.5 * Math.PI);
  return pts;
}

interface Edges {
  /** Lower edge of the panel. */
  panel: Pt[];
  /** Lower edge of the groove; same point count, same end points. */
  lower: Pt[];
}

function edges(b: number): Edges {
  const [ax, ay] = F.PANEL_CORNER_M;
  const top = F.PANEL_BOTTOM_M + ay;
  return {
    panel: lowerEdge(b, F.PANEL_BOTTOM_M, ax, ay),
    lower: lowerEdge(b, F.GROOVE_BOTTOM_M, F.GROOVE_CORNER_M, top - F.GROOVE_BOTTOM_M),
  };
}

/** The groove as seen from the front: a hole for the flat green face. */
export function grooveHole(b: number): Pt[] {
  const { panel, lower } = edges(b);
  return [...lower, ...panel.slice(1, -1).reverse()];
}

/**
 * Strip between two rows that share their first and last point, its normal
 * in the middle on the side of `facing`.
 */
function strip(a: Vector3[], b: Vector3[], facing: Vector3): BufferGeometry {
  const n = a.length;
  const pos: number[] = [];
  for (const p of a) pos.push(p.x, p.y, p.z);
  for (const p of b.slice(1, -1)) pos.push(p.x, p.y, p.z);
  const ib = (i: number): number => (i === 0 ? 0 : i === n - 1 ? n - 1 : n + i - 1);
  const mid = Math.floor(n / 2);
  const e1 = b[mid]!.clone().sub(a[mid]!);
  const e2 = a[mid + 1]!.clone().sub(a[mid]!);
  const flip = e1.cross(e2).dot(facing) < 0;
  const index: number[] = [];
  const tri = (i: number, j: number, k: number): void => {
    if (i === j || j === k || i === k) return;
    index.push(...(flip ? [i, k, j] : [i, j, k]));
  };
  for (let i = 0; i + 1 < n; i++) {
    tri(i, ib(i), ib(i + 1));
    tri(i, ib(i + 1), i + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * Sloping face and level step of the groove; the depth runs out towards the
 * panel sides, where the groove gets narrow.
 */
export function grooveSurfaces(b: number, zFace: number): BufferGeometry[] {
  const { panel, lower } = edges(b);
  const height = F.PANEL_BOTTOM_M - F.GROOVE_BOTTOM_M;
  const at = ([x, y]: Pt, z: number): Vector3 => new Vector3(x, y, z);
  const deepest = lower.map(([x, y], i) => {
    const [px, py] = panel[i]!;
    return at([x, y], zFace - (F.GROOVE_DEPTH_M * Math.hypot(px - x, py - y)) / height);
  });
  const front = (pts: Pt[]): Vector3[] => pts.map((p) => at(p, zFace));
  return [strip(front(panel), deepest, new Vector3(0, 0, 1)), strip(deepest, front(lower), new Vector3(0, 1, 0))];
}
