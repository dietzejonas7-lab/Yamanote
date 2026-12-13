/**
 * 2D polyline math in world metres (x = east, z = south), used by the data
 * pipeline. Pure functions, no Three.js.
 */

export interface P2 {
  x: number;
  z: number;
}

export function dist(a: P2, b: P2): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/** Cumulative arc length at every vertex (first entry 0). */
export function cumulativeLengths(pts: readonly P2[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1]! + dist(pts[i - 1]!, pts[i]!));
  return out;
}

/**
 * Centripetal Catmull-Rom spline (alpha = 0.5) through all vertices, sampled
 * so that no dense step is longer than `maxStep`. The curve passes exactly
 * through every input vertex; centripetal parametrisation avoids overshoot
 * and cusps at unevenly spaced OSM nodes.
 * Returns the dense points and, for each input vertex, its index in them.
 */
export function catmullRomDensify(
  pts: readonly P2[],
  maxStep: number,
): { points: P2[]; vertexIndex: number[] } {
  if (pts.length < 2) return { points: pts.map((p) => ({ ...p })), vertexIndex: pts.map((_, i) => i) };
  const points: P2[] = [{ ...pts[0]! }];
  const vertexIndex = [0];
  // Phantom end points: quadratic extrapolation through the last three
  // vertices (keeps the end curvature), linear with only two vertices.
  const extrapolate = (a: P2, b: P2, c: P2 | undefined): P2 =>
    c
      ? { x: 3 * a.x - 3 * b.x + c.x, z: 3 * a.z - 3 * b.z + c.z }
      : { x: 2 * a.x - b.x, z: 2 * a.z - b.z };
  const n0 = pts.length;
  const head = extrapolate(pts[0]!, pts[1]!, pts[2]);
  const tail = extrapolate(pts[n0 - 1]!, pts[n0 - 2]!, n0 > 2 ? pts[n0 - 3] : undefined);

  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p0 = i > 0 ? pts[i - 1]! : head;
    const p3 = i + 2 < pts.length ? pts[i + 2]! : tail;
    const t0 = 0;
    const t1 = t0 + Math.sqrt(Math.max(dist(p0, p1), 1e-9));
    const t2 = t1 + Math.sqrt(Math.max(dist(p1, p2), 1e-9));
    const t3 = t2 + Math.sqrt(Math.max(dist(p2, p3), 1e-9));
    const n = Math.max(1, Math.ceil(dist(p1, p2) / maxStep));
    for (let k = 1; k <= n; k++) {
      if (k === n) {
        points.push({ ...p2 });
        break;
      }
      const t = t1 + ((t2 - t1) * k) / n;
      points.push(barryGoldman(p0, p1, p2, p3, t0, t1, t2, t3, t));
    }
    vertexIndex.push(points.length - 1);
  }
  return { points, vertexIndex };
}

function lerpT(a: P2, b: P2, ta: number, tb: number, t: number): P2 {
  const u = (t - ta) / (tb - ta);
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}

function barryGoldman(
  p0: P2, p1: P2, p2: P2, p3: P2,
  t0: number, t1: number, t2: number, t3: number, t: number,
): P2 {
  const a1 = lerpT(p0, p1, t0, t1, t);
  const a2 = lerpT(p1, p2, t1, t2, t);
  const a3 = lerpT(p2, p3, t2, t3, t);
  const b1 = lerpT(a1, a2, t0, t2, t);
  const b2 = lerpT(a2, a3, t1, t3, t);
  return lerpT(b1, b2, t1, t2, t);
}

/** Point at arc length `s` on a polyline with precomputed cumulative lengths. */
export function pointAt(pts: readonly P2[], cum: readonly number[], s: number): P2 {
  const last = pts.length - 1;
  if (s <= 0) return { ...pts[0]! };
  if (s >= cum[last]!) return { ...pts[last]! };
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid]! <= s) lo = mid;
    else hi = mid;
  }
  const seg = cum[hi]! - cum[lo]!;
  const u = seg > 0 ? (s - cum[lo]!) / seg : 0;
  const a = pts[lo]!;
  const b = pts[hi]!;
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}

/** Samples the polyline every `step` metres from s = 0; the last sample is the exact end. */
export function resample(pts: readonly P2[], step: number): { points: P2[]; length: number } {
  const cum = cumulativeLengths(pts);
  const length = cum[cum.length - 1]!;
  const points: P2[] = [];
  for (let s = 0; s < length - 1e-9; s += step) points.push(pointAt(pts, cum, s));
  points.push({ ...pts[pts.length - 1]! });
  return { points, length };
}

export interface Projection {
  /** Arc length of the nearest point. */
  s: number;
  /** Signed lateral distance: positive = left of the direction of increasing s. */
  offset: number;
}

/** Nearest point on the polyline (global search; fine for pipeline-sized data). */
export function projectOnPolyline(pts: readonly P2[], cum: readonly number[], p: P2): Projection {
  let best: Projection = { s: 0, offset: Infinity };
  let bestDist = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len2 = dx * dx + dz * dz;
    if (len2 === 0) continue;
    const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2));
    const qx = a.x + dx * u;
    const qz = a.z + dz * u;
    const d = Math.hypot(p.x - qx, p.z - qz);
    if (d < bestDist) {
      bestDist = d;
      // Left normal of (dx, dz) in x/z with z = south is (dz, -dx).
      const side = (p.x - qx) * dz - (p.z - qz) * dx >= 0 ? 1 : -1;
      best = { s: cum[i - 1]! + Math.sqrt(len2) * u, offset: side * d };
    }
  }
  return best;
}

/**
 * Radius of the circle through the points at s - h, s, s + h (Infinity on
 * straight track). Used as a plausibility check of the reconstructed curve.
 */
export function radiusAt(pts: readonly P2[], cum: readonly number[], s: number, h: number): number {
  const a = pointAt(pts, cum, s - h);
  const b = pointAt(pts, cum, s);
  const c = pointAt(pts, cum, s + h);
  const cross = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  if (Math.abs(cross) < 1e-12) return Infinity;
  return (dist(a, b) * dist(b, c) * dist(a, c)) / (2 * Math.abs(cross));
}

/**
 * Gaussian smoothing of an evenly sampled polyline (sigma in samples).
 * Ends are padded by point reflection (p[-k] = 2 p[0] - p[k]), which keeps
 * the end points fixed and straight lines unchanged. A circle of radius R
 * shrinks by about sigma² / (2 R) (sigma in metres).
 */
export function gaussianSmooth(pts: readonly P2[], sigma: number): P2[] {
  if (sigma <= 0 || pts.length < 3) return pts.map((p) => ({ ...p }));
  const radius = Math.ceil(3 * sigma);
  const weights: number[] = [];
  for (let k = -radius; k <= radius; k++) weights.push(Math.exp(-(k * k) / (2 * sigma * sigma)));
  const n = pts.length;
  const at = (i: number): P2 => {
    if (i < 0) {
      const p = pts[Math.min(-i, n - 1)]!;
      return { x: 2 * pts[0]!.x - p.x, z: 2 * pts[0]!.z - p.z };
    }
    if (i >= n) {
      const p = pts[Math.max(2 * (n - 1) - i, 0)]!;
      return { x: 2 * pts[n - 1]!.x - p.x, z: 2 * pts[n - 1]!.z - p.z };
    }
    return pts[i]!;
  };
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    let x = 0;
    let z = 0;
    let w = 0;
    for (let k = -radius; k <= radius; k++) {
      const p = at(i + k);
      const wk = weights[k + radius]!;
      x += p.x * wk;
      z += p.z * wk;
      w += wk;
    }
    out.push({ x: x / w, z: z / w });
  }
  return out;
}
