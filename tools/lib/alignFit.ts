/**
 * Fits a straight/transition/arc chain to a reference line by least squares.
 *
 * Fits work on a window of elements between two straights; the chain
 * before and after the window stays exactly where it is (the window end is
 * tied to its old pose), so a local change costs only a local fit.
 */
import {
  type Chain,
  type Element,
  elementStarts,
  type Pose,
  projectOrdered,
  resolve,
} from './alignGeom.ts';
import type { P2 } from './geom.ts';
import { levenbergMarquardt } from './leastSquares.ts';

/** Weight of the "chain starts/ends at the reference ends" residuals. */
const END_WEIGHT = 10;
/**
 * Weight of the "window ends at its old pose" residuals (heading error times
 * TIE_LEVER_M). Much stiffer ties make the normal equations ill-conditioned;
 * what leaks through is caught by checking all points after every change.
 */
const TIE_WEIGHT = 100;
const TIE_LEVER_M = 100;
// PLACEHOLDER(min-curve-radius): smallest arc radius the fit may use. OSM
// kinks would otherwise become tiny, very tight arcs; a curve that ends up
// exactly at this bound is listed in the build report.
export const MIN_RADIUS_M = 200;
/** Residuals this far before a changed element are recomputed too. */
const PARTIAL_MARGIN_M = 5;

export const maxAbs = (v: readonly number[]) => v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
export const rms = (v: readonly number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0) / Math.max(v.length, 1));

/** Lateral offsets (left +) and positions of points ordered along the chain. */
export function project(chain: Chain, pts: readonly P2[]): { s: number[]; offset: number[] } {
  const segs = resolve(chain.elements);
  const pr = projectOrdered(segs, elementStarts(chain.start, segs), pts);
  return { s: pr.map((q) => q.s), offset: pr.map((q) => q.offset) };
}

/** Cumulative start position of every element plus the total length. */
export function elementPositions(chain: Chain): number[] {
  const out = [0];
  for (const e of chain.elements) out.push(out[out.length - 1]! + e.length);
  return out;
}

const firstIndexAtLeast = (sorted: readonly number[], v: number) => {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid]! < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

/**
 * Least-squares fit of the lengths and arc curvatures of elements
 * [from, to] (both must be straights). Ends of the whole chain are free
 * (start pose fitted, along-track ends tied to the reference ends); inner
 * window ends keep the chain outside the window unchanged.
 */
export interface WindowOptions {
  /**
   * 'tie': the window ends at its old end pose, so the chain behind it stays
   * where it is. 'free': the chain behind follows rigidly; only reference
   * points up to the middle of the last straight count.
   */
  end: 'tie' | 'free';
  maxIter?: number;
}

export function fitWindow(chain: Chain, ref: readonly P2[], from: number, to: number, opt: WindowOptions): Chain {
  const els = chain.elements;
  if (els[from]!.kind !== 'straight' || els[to]!.kind !== 'straight') throw new Error('window must start and end with a straight');
  const segsAll = resolve(els);
  const startsAll = elementStarts(chain.start, segsAll);
  const pos = elementPositions(chain);
  const refS = projectOrdered(segsAll, startsAll, ref).map((q) => q.s);
  const atStart = from === 0;
  const atEnd = to === els.length - 1;
  const i0 = atStart ? 0 : firstIndexAtLeast(refS, pos[from]!);
  const tied = !atEnd && opt.end === 'tie';
  const sEnd = atEnd ? Infinity : tied ? pos[to + 1]! : (pos[to]! + pos[to + 1]!) / 2;
  const i1 = firstIndexAtLeast(refS, sEnd);
  const pts = ref.slice(i0, i1);
  const ptsS = refS.slice(i0, i1).map((s) => s - pos[from]!);
  const tie: Pose = startsAll[to + 1]!;

  // Parameters: [start pose if atStart] then per element its length and (arcs) curvature.
  const win = els.slice(from, to + 1);
  const colElement: number[] = [];
  const steps: number[] = [];
  const lower: number[] = [];
  const upper: number[] = [];
  if (atStart) {
    colElement.push(0, 0, 0);
    steps.push(1e-4, 1e-4, 1e-7);
    lower.push(-Infinity, -Infinity, -Infinity);
    upper.push(Infinity, Infinity, Infinity);
  }
  const p0: number[] = atStart ? [chain.start.x, chain.start.z, chain.start.phi] : [];
  win.forEach((e, k) => {
    colElement.push(k);
    steps.push(1e-4);
    lower.push(0);
    upper.push(Infinity);
    p0.push(e.length);
    if (e.kind === 'arc') {
      colElement.push(Math.max(k - 1, 0)); // the transition before the arc depends on it
      steps.push(1e-8);
      lower.push(-1 / MIN_RADIUS_M);
      upper.push(1 / MIN_RADIUS_M);
      p0.push(Math.max(-1 / MIN_RADIUS_M, Math.min(1 / MIN_RADIUS_M, e.kappa)));
    }
  });

  const build = (p: Float64Array): Chain => {
    let c = atStart ? 3 : 0;
    const start: Pose = atStart ? { x: p[0]!, z: p[1]!, phi: p[2]! } : startsAll[from]!;
    const elements: Element[] = win.map((e) => {
      const length = p[c++]!;
      return { kind: e.kind, length, kappa: e.kind === 'arc' ? p[c++]! : 0 };
    });
    return { start, elements };
  };
  const extra = tied ? 4 : 2;
  const residuals = (p: Float64Array, changed?: number, base?: Float64Array): Float64Array => {
    const c = build(p);
    const segs = resolve(c.elements);
    const starts = elementStarts(c.start, segs);
    const r = new Float64Array(pts.length + extra);
    let first = 0;
    if (changed !== undefined && base && !(atStart && changed < 3)) {
      const sFrom = elementPositions(c)[colElement[changed]!]! - PARTIAL_MARGIN_M;
      first = firstIndexAtLeast(ptsS, sFrom);
      r.set(base.subarray(0, first));
    }
    const proj = projectOrdered(segs, starts, first > 0 ? pts.slice(first) : pts);
    for (let i = 0; i < proj.length; i++) r[first + i] = proj[i]!.offset;
    const s = starts[0]!;
    const e = starts[starts.length - 1]!;
    const n = pts.length;
    if (atStart) r[n] = END_WEIGHT * along(s, ref[0]!);
    if (atEnd) r[n + 1] = END_WEIGHT * along(e, ref[ref.length - 1]!);
    else if (tied) {
      r[n + 1] = TIE_WEIGHT * (e.x - tie.x);
      r[n + 2] = TIE_WEIGHT * (e.z - tie.z);
      r[n + 3] = TIE_WEIGHT * TIE_LEVER_M * (e.phi - tie.phi);
    }
    return r;
  };
  const res = levenbergMarquardt(
    { residuals, steps: Float64Array.from(steps), lower: Float64Array.from(lower), upper: Float64Array.from(upper) },
    Float64Array.from(p0),
    opt.maxIter ?? 30,
  );
  const fitted = build(res.p);
  return {
    start: atStart ? fitted.start : chain.start,
    elements: [...els.slice(0, from), ...fitted.elements, ...els.slice(to + 1)],
  };
}

/** Signed distance of q from pose p along its heading. */
function along(p: Pose, q: P2): number {
  return (p.x - q.x) * Math.cos(p.phi) - (p.z - q.z) * Math.sin(p.phi);
}

/** Fits the whole chain at once (one window from the first to the last straight). */
export function fitChain(chain: Chain, ref: readonly P2[], maxIter = 40): Chain {
  return fitWindow(chain, ref, 0, chain.elements.length - 1, { end: 'free', maxIter });
}

/**
 * Refines the chain in overlapping windows of three curves, front to back.
 * Each window is tied to the chain behind it, so every fit is small.
 */
export function fitSweep(chain: Chain, ref: readonly P2[], maxIter = 30): Chain {
  let c = chain;
  const curves = (c.elements.length - 1) / 4;
  for (let k = 0; k < Math.max(curves - 1, 1); k++) {
    const from = 4 * Math.max(k - 1, 0);
    const to = 4 * Math.min(k + 2, curves);
    c = fitWindow(c, ref, from, to, { end: 'tie', maxIter });
  }
  return c;
}
