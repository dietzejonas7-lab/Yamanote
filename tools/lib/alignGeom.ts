/**
 * Horizontal track alignment as railways are designed: a chain of straights,
 * transition curves (clothoids, curvature changing linearly) and circular
 * arcs, continuous in position, heading and curvature. Pure math in world
 * metres (x = east, z = south).
 *
 * Heading phi: direction (cos phi, -sin phi), so phi = 0 is east and
 * phi = π/2 north. Curvature kappa > 0 turns left (phi grows).
 * The left normal of a heading is (-sin phi, -cos phi).
 */
import type { P2 } from './geom.ts';

export interface Pose {
  x: number;
  z: number;
  phi: number;
}

export type ElementKind = 'straight' | 'transition' | 'arc';

export interface Element {
  kind: ElementKind;
  length: number;
  /** Curvature of an arc (1 / signed radius); ignored for the other kinds. */
  kappa: number;
}

export interface Chain {
  start: Pose;
  elements: Element[];
}

/** Element with its curvature at both ends resolved. */
export interface Segment {
  length: number;
  k0: number;
  k1: number;
}

/** A transition runs from the curvature of the element before it to the one after it. */
export function resolve(elements: readonly Element[]): Segment[] {
  const kOf = (e: Element | undefined) => (e && e.kind === 'arc' ? e.kappa : 0);
  return elements.map((e, i) =>
    e.kind === 'transition'
      ? { length: e.length, k0: kOf(elements[i - 1]), k1: kOf(elements[i + 1]) }
      : { length: e.length, k0: kOf(e), k1: kOf(e) },
  );
}

/** Pose after `t` metres on a constant-curvature element (exact). */
export function advanceArc(p: Pose, kappa: number, t: number): Pose {
  const half = (kappa * t) / 2;
  // Chord of length t·sinc(half) in the direction of the mid heading.
  const sinc = Math.abs(half) < 1e-4 ? 1 - (half * half) / 6 : Math.sin(half) / half;
  const a = p.phi + half;
  return { x: p.x + t * sinc * Math.cos(a), z: p.z - t * sinc * Math.sin(a), phi: p.phi + 2 * half };
}

/** Curvature at run length t on a segment (constant beyond its ends). */
export function kappaAt(seg: Segment, t: number): number {
  if (t <= 0 || seg.length <= 0) return seg.k0;
  if (t >= seg.length) return seg.k1;
  return seg.k0 + ((seg.k1 - seg.k0) * t) / seg.length;
}

// 5-point Gauss–Legendre nodes and weights on [-1, 1].
const GL_X = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664];
const GL_W = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891];
/** Largest heading change integrated by one Gauss–Legendre piece (radians). */
const GL_PIECE_TURN = 0.3;

/**
 * Pose after `t` metres on a segment. Beyond its ends a segment continues
 * with its end curvature (used when projecting points). Transitions
 * (Fresnel integrals) use Gauss–Legendre quadrature in pieces of at most
 * GL_PIECE_TURN heading change: heading exact, position error < 1e-8 m.
 */
export function advance(p: Pose, seg: Segment, t: number): Pose {
  if (seg.k0 === seg.k1 || t <= 0) return advanceArc(p, seg.k0, t);
  if (t > seg.length) return advanceArc(advance(p, seg, seg.length), seg.k1, t - seg.length);
  const c = (seg.k1 - seg.k0) / seg.length;
  const kMax = Math.max(Math.abs(seg.k0), Math.abs(seg.k1));
  const n = Math.max(1, Math.ceil((kMax * t) / GL_PIECE_TURN));
  const h = t / n;
  let x = p.x;
  let z = p.z;
  for (let j = 0; j < n; j++) {
    for (let g = 0; g < 5; g++) {
      const tau = (j + (GL_X[g]! + 1) / 2) * h;
      const th = p.phi + seg.k0 * tau + (c * tau * tau) / 2;
      const w = (GL_W[g]! * h) / 2;
      x += w * Math.cos(th);
      z -= w * Math.sin(th);
    }
  }
  return { x, z, phi: p.phi + seg.k0 * t + (c * t * t) / 2 };
}

/** Start pose of every element plus the end pose (length elements + 1). */
export function elementStarts(start: Pose, segs: readonly Segment[]): Pose[] {
  const out = [start];
  for (const s of segs) out.push(advance(out[out.length - 1]!, s, s.length));
  return out;
}

export function chainLength(chain: Chain): number {
  return chain.elements.reduce((sum, e) => sum + e.length, 0);
}

/** Points every `step` metres from the start; the last point is the exact end. */
export function sampleChain(chain: Chain, step: number): P2[] {
  const segs = resolve(chain.elements);
  const starts = elementStarts(chain.start, segs);
  const out: P2[] = [];
  let e = 0;
  let s0 = 0;
  const length = chainLength(chain);
  for (let s = 0; s < length - 1e-9; s += step) {
    while (e < segs.length - 1 && s > s0 + segs[e]!.length) s0 += segs[e++]!.length;
    const p = advance(starts[e]!, segs[e]!, s - s0);
    out.push({ x: p.x, z: p.z });
  }
  const end = starts[starts.length - 1]!;
  out.push({ x: end.x, z: end.z });
  return out;
}

/** Foot point of q on the (extended) segment: run length t and lateral offset (left +). */
export function projectOnSegment(p: Pose, seg: Segment, q: P2): { t: number; offset: number } {
  let t = (q.x - p.x) * Math.cos(p.phi) - (q.z - p.z) * Math.sin(p.phi);
  let offset = 0;
  for (let k = 0; k < 6; k++) {
    const f = advance(p, seg, t);
    const c = Math.cos(f.phi);
    const s = Math.sin(f.phi);
    const ex = q.x - f.x;
    const ez = q.z - f.z;
    const along = ex * c - ez * s;
    offset = -ex * s - ez * c;
    if (Math.abs(along) < 1e-7) break;
    t += along / (1 - kappaAt(seg, t) * offset);
  }
  return { t, offset };
}

export interface ChainProjection {
  /** Arc length along the chain (may be < 0 or > length beyond the ends). */
  s: number;
  offset: number;
  element: number;
}

/**
 * Projects points that are ordered along the chain (e.g. a resampled
 * reference line), walking the elements with a moving pointer, so the cost
 * is linear. Beyond the ends the first/last element is extended.
 */
export function projectOrdered(segs: readonly Segment[], starts: readonly Pose[], pts: readonly P2[]): ChainProjection[] {
  const out: ChainProjection[] = [];
  let e = 0;
  let s0 = 0;
  for (const q of pts) {
    let pr = projectOnSegment(starts[e]!, segs[e]!, q);
    let movedOn = false;
    for (let guard = 0; guard < 2 * segs.length; guard++) {
      if (pr.t > segs[e]!.length && e < segs.length - 1) {
        s0 += segs[e]!.length;
        e++;
        movedOn = true;
      } else if (pr.t < 0 && e > 0 && !movedOn) {
        e--;
        s0 -= segs[e]!.length;
      } else break;
      pr = projectOnSegment(starts[e]!, segs[e]!, q);
    }
    out.push({ s: s0 + pr.t, offset: pr.offset, element: e });
  }
  return out;
}
