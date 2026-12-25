/**
 * The city is laid out in our track's frame: s along the line, lateral
 * offset across it (positive = left). This module maps (s, lateral) to the
 * world, gives the curvature, and knows how far out each s "owns" the land:
 * beyond that limit another part of the line is nearer, so the frame would
 * fold over itself (inside curves). Engine-free.
 */
import type { AlignmentElement } from '../routeData.ts';
import type { TrackPath, TrackSample } from '../trackPath.ts';

/** Grid step of the ownership limit along s. */
const LIMIT_STEP_M = 5;
const FAR = 1e6;

export interface CityFrame {
  readonly sMin: number;
  readonly sMax: number;
  /** World (x, z) of the point at s and lateral offset l. */
  point(s: number, l: number): [number, number];
  /** Unit tangent (dx, dz) of our line at s. */
  tangent(s: number): [number, number];
  /** Curvature 1/R at s, positive when the line turns left; 0 beyond the ends. */
  curvature(s: number): number;
  /**
   * Largest lateral distance on `side` (+1 left, −1 right) whose points still
   * have s as their nearest point of the line (extended straight beyond its ends).
   */
  ownedLimit(s: number, side: 1 | -1): number;
}

function curvatureFrom(alignment: readonly AlignmentElement[]): (s: number) => number {
  return (s) => {
    for (const e of alignment) {
      if (s >= e.s0 && s <= e.s0 + e.length) return e.k0 + ((e.k1 - e.k0) * (s - e.s0)) / (e.length || 1);
    }
    return 0;
  };
}

export function createCityFrame(path: TrackPath, alignment: readonly AlignmentElement[], sMin: number, sMax: number): CityFrame {
  const q: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  const n = Math.floor((sMax - sMin) / LIMIT_STEP_M) + 1;
  const px = new Float64Array(n);
  const pz = new Float64Array(n);
  const nx = new Float64Array(n);
  const nz = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    path.sample(sMin + i * LIMIT_STEP_M, q);
    px[i] = q.x;
    pz[i] = q.z;
    nx[i] = q.dz;
    nz[i] = -q.dx;
  }
  // The point at lateral l stays nearest to sample i while |P + lN − Pj| ≥ l for every j:
  // l ≤ |Pi − Pj|² / (2 N·(Pj − Pi)) for each j on that side.
  const limits = [new Float64Array(n).fill(FAR), new Float64Array(n).fill(FAR)];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const ex = px[j]! - px[i]!;
      const ez = pz[j]! - pz[i]!;
      const along = ex * nx[i]! + ez * nz[i]!;
      if (Math.abs(along) < 1e-9) continue;
      const lim = (ex * ex + ez * ez) / (2 * Math.abs(along));
      const k = along > 0 ? 0 : 1;
      if (lim < limits[k]![i]!) limits[k]![i] = lim;
    }
  }
  const curvature = curvatureFrom(alignment);
  return {
    sMin,
    sMax,
    point(s, l) {
      path.sample(s, q);
      return [q.x + q.dz * l, q.z - q.dx * l];
    },
    tangent(s) {
      path.sample(s, q);
      return [q.dx, q.dz];
    },
    curvature,
    ownedLimit(s, side) {
      const u = (s - sMin) / LIMIT_STEP_M;
      const i = Math.max(0, Math.min(n - 1, Math.floor(u)));
      const j = Math.min(n - 1, i + 1);
      const arr = limits[side === 1 ? 0 : 1]!;
      return Math.min(arr[i]!, arr[j]!);
    },
  };
}

/** Length along the line at lateral l per metre of s (shorter inside a curve); never below `floor`. */
export function stretchAt(frame: CityFrame, s: number, l: number, floor = 0): number {
  return Math.max(floor, 1 - frame.curvature(s) * l);
}
