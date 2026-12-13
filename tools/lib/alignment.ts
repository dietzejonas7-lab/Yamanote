/**
 * Track alignment from the OSM nodes of our track: straights, transition
 * curves and circular arcs (as railways are built) instead of a smoothed
 * line through every OSM node. A curve is kept only where a straight would
 * leave the OSM data by more than ALIGNMENT_TOLERANCE_M.
 *
 *   1. first guess from the heading profile (alignInit.ts),
 *   2. least-squares fit in overlapping windows (alignFit.ts),
 *   3. remove curves that the tolerance does not need,
 *   4. final least-squares fit of the whole chain.
 */
import type { AlignmentElement } from '../../src/world/routeData.ts';
import { type Chain, chainLength, resolve } from './alignGeom.ts';
import { fitChain, fitSweep, MIN_RADIUS_M, maxAbs, project, rms } from './alignFit.ts';
import { curveTurn, simplifyChain } from './alignSimplify.ts';
import { initialChain } from './alignInit.ts';
import { catmullRomDensify, gaussianSmooth, resample, type P2 } from './geom.ts';

// PLACEHOLDER(alignment-tolerance): largest distance of an OSM node from the
// fitted track. OSM traces aerial imagery to about a metre.
export const ALIGNMENT_TOLERANCE_M = 1.5;
/** Reference line for the fit: spline through the OSM nodes, every REF_STEP_M. */
const REF_STEP_M = 2;
/** Heading profile for the first guess: smoothed spline (removes node jitter). */
const INIT_SMOOTH_SIGMA_M = 10;
/** Runs of constant heading (± this, at least PLATEAU_MIN_M long) become straights in the first guess. */
const PLATEAU_HALF_RANGE_DEG = 0.15;
const PLATEAU_MIN_M = 20;

const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;

export interface AlignmentFit {
  chain: Chain;
  /** Lateral distance of every OSM node from the fitted track (left +). */
  nodeOffsets: number[];
  log: string[];
}

export function fitAlignment(nodePts: readonly P2[]): AlignmentFit {
  const log: string[] = [];
  const spline = resample(catmullRomDensify(nodePts, 0.25).points, 1).points;
  const smooth = resample(gaussianSmooth(spline, INIT_SMOOTH_SIGMA_M), 1).points;
  const ref = resample(spline, REF_STEP_M).points;

  const first = initialChain(smooth, 1, {
    halfRange: (PLATEAU_HALF_RANGE_DEG * Math.PI) / 180,
    minCount: PLATEAU_MIN_M + 1,
  });
  const fitted = fitSweep(fitSweep(first, ref), ref);
  const curves = (c: Chain) => c.elements.filter((e) => e.kind === 'arc').length;
  log.push(`first fit: ${curves(fitted)} curves, OSM nodes max ${maxAbs(project(fitted, nodePts).offset).toFixed(2)} m`);

  const simple = simplifyChain(fitted, ref, nodePts, { tolerance: ALIGNMENT_TOLERANCE_M });
  const polished = fitChain(simple, ref, 20);
  // The final fit minimises the RMS; keep it only if it stays within the tolerance.
  const simpleMax = maxAbs(project(simple, nodePts).offset);
  const polishedMax = maxAbs(project(polished, nodePts).offset);
  const chain = polishedMax <= Math.max(ALIGNMENT_TOLERANCE_M, simpleMax) ? polished : simple;
  const nodeOffsets = project(chain, nodePts).offset;
  log.push(
    `alignment: ${curves(chain)} curves, ${chainLength(chain).toFixed(1)} m; OSM nodes max ` +
      `${maxAbs(nodeOffsets).toFixed(2)} m, RMS ${rms(nodeOffsets).toFixed(2)} m (tolerance ${ALIGNMENT_TOLERANCE_M} m)`,
  );
  if (maxAbs(nodeOffsets) > ALIGNMENT_TOLERANCE_M) log.push('  WARNING: tolerance not reached');
  return { chain, nodeOffsets, log };
}

/** Elements with position and end curvatures for the route file; empty elements dropped. */
export function alignmentElements(chain: Chain): AlignmentElement[] {
  const segs = resolve(chain.elements);
  const out: AlignmentElement[] = [];
  let s = 0;
  chain.elements.forEach((e, i) => {
    const seg = segs[i]!;
    if (e.length >= 0.005) {
      out.push({ kind: e.kind, s0: round(s, 3), length: round(e.length, 3), k0: round(seg.k0, 8), k1: round(seg.k1, 8) });
    }
    s += e.length;
  });
  return out;
}

/** One line per curve: position, turn, radius, transition lengths. */
export function curveReport(chain: Chain): string[] {
  const out: string[] = [];
  let s = 0;
  const els = chain.elements;
  els.forEach((e, i) => {
    if (e.kind === 'arc') {
      const t0 = els[i - 1]!;
      const t1 = els[i + 1]!;
      const start = s - t0.length;
      const turn = (curveTurn(els, i) * 180) / Math.PI;
      const r = 1 / e.kappa;
      const bound = Math.abs(Math.abs(r) - MIN_RADIUS_M) < 0.5 ? '  (at the radius bound)' : '';
      out.push(
        `  s ${start.toFixed(0).padStart(4)}–${(s + e.length + t1.length).toFixed(0).padStart(4)}: ` +
          `${turn >= 0 ? 'left ' : 'right'} ${Math.abs(turn).toFixed(2).padStart(5)}°, R ${Math.abs(r).toFixed(0).padStart(4)} m, ` +
          `arc ${e.length.toFixed(0)} m, transitions ${t0.length.toFixed(0)}/${t1.length.toFixed(0)} m${bound}`,
      );
    }
    s += e.length;
  });
  return out;
}

/**
 * How far a single straight line between two positions would be from the
 * track: largest distance of the track from its total-least-squares line.
 */
export function straightLineDeviation(points: readonly P2[], step: number, s0: number, s1: number): number {
  const pts = points.slice(Math.ceil(s0 / step), Math.floor(s1 / step) + 1);
  const n = pts.length;
  const cx = pts.reduce((a, p) => a + p.x, 0) / n;
  const cz = pts.reduce((a, p) => a + p.z, 0) / n;
  let sxx = 0;
  let szz = 0;
  let sxz = 0;
  for (const p of pts) {
    sxx += (p.x - cx) ** 2;
    szz += (p.z - cz) ** 2;
    sxz += (p.x - cx) * (p.z - cz);
  }
  const a = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  const nx = -Math.sin(a);
  const nz = Math.cos(a);
  return pts.reduce((m, p) => Math.max(m, Math.abs((p.x - cx) * nx + (p.z - cz) * nz)), 0);
}
