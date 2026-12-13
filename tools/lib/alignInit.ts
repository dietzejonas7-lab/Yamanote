/**
 * First guess of the alignment from the heading profile of a smoothed
 * centreline: runs of (almost) constant heading become straights, the
 * heading ramps between them arcs. Deliberately fine-grained – the
 * least-squares fit and simplification in alignFit.ts decide what stays.
 */
import type { Chain } from './alignGeom.ts';
import { chainFromTangents, type TangentLine } from './alignTangents.ts';

/** Initial transition length: a quarter of the heading ramp, at most this. */
const INIT_TRANSITION_MAX_M = 30;
/** Numerical guard for the first guess only. */
const MIN_INIT_RADIUS_M = 50;
import type { P2 } from './geom.ts';

/** Unwrapped heading phi (see alignGeom.ts) at every point, from ±k neighbours. */
export function headings(pts: readonly P2[], k: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - k)]!;
    const b = pts[Math.min(pts.length - 1, i + k)]!;
    let phi = Math.atan2(-(b.z - a.z), b.x - a.x);
    if (i > 0) {
      const prev = out[i - 1]!;
      phi += 2 * Math.PI * Math.round((prev - phi) / (2 * Math.PI));
    }
    out.push(phi);
  }
  return out;
}

/**
 * Non-overlapping index ranges [a, b] in which the heading spans at most
 * 2·halfRange, chosen longest first; ranges shorter than minCount are dropped.
 * Sorted by position.
 */
export function findPlateaus(phi: readonly number[], halfRange: number, minCount: number): [number, number][] {
  const n = phi.length;
  // reach[i] = last index j such that phi[i..j] spans ≤ 2·halfRange (two pointers + monotonic deques).
  const reach = new Int32Array(n);
  const maxQ: number[] = [];
  const minQ: number[] = [];
  let j = -1;
  let headMax = 0;
  let headMin = 0;
  for (let i = 0; i < n; i++) {
    while (headMax < maxQ.length && maxQ[headMax]! < i) headMax++;
    while (headMin < minQ.length && minQ[headMin]! < i) headMin++;
    while (j + 1 < n) {
      const v = phi[j + 1]!;
      const hi = Math.max(v, headMax < maxQ.length ? phi[maxQ[headMax]!]! : v);
      const lo = Math.min(v, headMin < minQ.length ? phi[minQ[headMin]!]! : v);
      if (hi - lo > 2 * halfRange) break;
      j++;
      while (maxQ.length > headMax && phi[maxQ[maxQ.length - 1]!]! <= v) maxQ.pop();
      maxQ.push(j);
      while (minQ.length > headMin && phi[minQ[minQ.length - 1]!]! >= v) minQ.pop();
      minQ.push(j);
    }
    reach[i] = Math.max(j, i);
  }

  const used = new Uint8Array(n);
  const out: [number, number][] = [];
  for (;;) {
    let best: [number, number] | undefined;
    let nextUsed = n;
    for (let i = n - 1; i >= 0; i--) {
      if (used[i]) {
        nextUsed = i;
        continue;
      }
      const b = Math.min(reach[i]!, nextUsed - 1);
      if (!best || b - i >= best[1] - best[0]) best = [i, b];
    }
    if (!best || best[1] - best[0] + 1 < minCount) break;
    used.fill(1, best[0], best[1] + 1);
    out.push(best);
  }
  return out.sort((p, q) => p[0] - q[0]);
}

interface Knot {
  a: number;
  b: number;
  phi: number;
}

export interface InitOptions {
  /** Plateau heading tolerance (radians, ±). */
  halfRange: number;
  /** Shortest plateau in samples. */
  minCount: number;
}

/** Initial chain for evenly spaced points (spacing `step` metres). */
export function initialChain(pts: readonly P2[], step: number, opt: InitOptions): Chain {
  const phi = headings(pts, 2);
  const mean = (a: number, b: number) => {
    let sum = 0;
    for (let i = a; i <= b; i++) sum += phi[i]!;
    return sum / (b - a + 1);
  };
  const knots: Knot[] = findPlateaus(phi, opt.halfRange, opt.minCount).map(([a, b]) => ({ a, b, phi: mean(a, b) }));
  const last = pts.length - 1;
  if (knots.length === 0 || knots[0]!.a > 0) knots.unshift({ a: 0, b: 0, phi: phi[0]! });
  if (knots[knots.length - 1]!.b < last) knots.push({ a: last, b: last, phi: phi[last]! });

  // A heading ramp that overshoots both neighbours is a reverse curve:
  // add a zero-length straight at its extreme heading.
  const withExtremes: Knot[] = [knots[0]!];
  for (let k = 1; k < knots.length; k++) {
    const prev = knots[k - 1]!;
    const next = knots[k]!;
    const hi = Math.max(prev.phi, next.phi) + 2 * opt.halfRange;
    const lo = Math.min(prev.phi, next.phi) - 2 * opt.halfRange;
    const extra: Knot[] = [];
    let iMax = -1;
    let iMin = -1;
    for (let i = prev.b + 1; i < next.a; i++) {
      if (phi[i]! > hi && (iMax < 0 || phi[i]! > phi[iMax]!)) iMax = i;
      if (phi[i]! < lo && (iMin < 0 || phi[i]! < phi[iMin]!)) iMin = i;
    }
    if (iMax >= 0) extra.push({ a: iMax, b: iMax, phi: phi[iMax]! });
    if (iMin >= 0) extra.push({ a: iMin, b: iMin, phi: phi[iMin]! });
    withExtremes.push(...extra.sort((p, q) => p.a - q.a), next);
  }

  // One tangent line per knot; a curve sized from the heading ramp per corner.
  let ks = withExtremes;
  for (let attempt = 0; attempt < ks.length; attempt++) {
    const lines = ks.map((k) => tangentLine(pts, k));
    const sizes = ks.slice(1).map((next, k) => {
      const ramp = Math.max(next.a - ks[k]!.b, 1) * step;
      const transition = Math.min(ramp / 4, INIT_TRANSITION_MAX_M);
      const turn = Math.abs(next.phi - ks[k]!.phi);
      return { radius: Math.max((ramp - transition) / Math.max(turn, 1e-6), MIN_INIT_RADIUS_M), transition };
    });
    const chain = chainFromTangents(lines, sizes, pts[0]!, pts[pts.length - 1]!);
    if (chain) return chain;
    // Lines that do not meet in travel order: drop the shortest inner knot and retry.
    let worst = 1;
    for (let k = 1; k < ks.length - 1; k++) if (ks[k]!.b - ks[k]!.a < ks[worst]!.b - ks[worst]!.a) worst = k;
    ks = ks.filter((_, k) => k !== worst);
  }
  throw new Error('no consistent tangent lines found');
}

/** Tangent line of a knot: total-least-squares line of a plateau, or the point and heading of a single sample. */
function tangentLine(pts: readonly P2[], k: Knot): TangentLine {
  if (k.b - k.a < 2) return { x: pts[k.a]!.x, z: pts[k.a]!.z, phi: k.phi };
  let cx = 0;
  let cz = 0;
  for (let i = k.a; i <= k.b; i++) {
    cx += pts[i]!.x;
    cz += pts[i]!.z;
  }
  const n = k.b - k.a + 1;
  cx /= n;
  cz /= n;
  let sxx = 0;
  let szz = 0;
  let sxz = 0;
  for (let i = k.a; i <= k.b; i++) {
    const dx = pts[i]!.x - cx;
    const dz = pts[i]!.z - cz;
    sxx += dx * dx;
    szz += dz * dz;
    sxz += dx * dz;
  }
  // Principal axis angle in x/z, converted to a heading close to the plateau mean.
  const axis = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  let h = -axis;
  h += Math.PI * Math.round((k.phi - h) / Math.PI);
  return { x: cx, z: cz, phi: h };
}
