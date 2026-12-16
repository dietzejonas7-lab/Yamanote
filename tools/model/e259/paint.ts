/**
 * A loft painted in bands along its profile: each ring is cut at arc-length
 * positions that move from ring to ring, so colour edges run as smooth
 * curves over the surface (window outlines, stripes) instead of following
 * the profile points. Used for the E259 canopy and nose.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { loft } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';

export type P3 = [number, number, number];

export interface PaintRing {
  /** Right half of the profile (x ≥ 0), bottom to crown, counter-clockwise seen from +z. */
  pts: P3[];
  /** Band edges as arc lengths along pts in (x, y): 0, …, full length; non-decreasing. */
  cuts: number[];
}

/** Cumulative arc length of a profile in (x, y). */
export function arcLengths(pts: readonly P3[]): number[] {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) {
    acc.push(acc[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  }
  return acc;
}

/** Point at arc length s. */
export function pointAt(pts: readonly P3[], acc: readonly number[], s: number): P3 {
  const last = pts.length - 1;
  if (s <= 0) return pts[0]!;
  if (s >= acc[last]!) return pts[last]!;
  let i = 1;
  while (acc[i]! < s) i++;
  const t = (s - acc[i - 1]!) / Math.max(1e-9, acc[i]! - acc[i - 1]!);
  const a = pts[i - 1]!;
  const b = pts[i]!;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Arc length where the profile first reaches value v of coordinate c (0 = x falling, 1 = y rising), from index `from`. */
export function arcWhere(pts: readonly P3[], acc: readonly number[], c: 0 | 1, v: number, from = 0): number {
  const sign = c === 1 ? 1 : -1;
  for (let i = from + 1; i < pts.length; i++) {
    const a = sign * pts[i - 1]![c];
    const b = sign * pts[i]![c];
    if (b >= sign * v) {
      if (a >= sign * v) return acc[i - 1]!;
      return acc[i - 1]! + ((acc[i]! - acc[i - 1]!) * (sign * v - a)) / (b - a);
    }
  }
  return acc[pts.length - 1]!;
}

function grid(cols: P3[][], mirror: boolean): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const m = cols[0]!.length;
  for (const col of cols) for (const [x, y, z] of col) pos.push(mirror ? -x : x, y, z);
  for (let k = 0; k + 1 < cols.length; k++) {
    for (let i = 0; i + 1 < m; i++) {
      const a = k * m + i;
      const b = a + 1;
      const c = b + m;
      const d = a + m;
      if (mirror) index.push(a, c, b, a, d, c);
      else index.push(a, b, c, a, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * Lofts the rings (z increasing) band by band, both halves. `paint(band, k)`
 * gives the material between ring k and k + 1; runs of the same material
 * become one surface. Bands are resampled every `step` m or finer.
 */
export function paintedLoft(parts: Parts, rings: PaintRing[], paint: (band: number, k: number) => MaterialName, step = 0.05): void {
  const accs = rings.map((r) => arcLengths(r.pts));
  const bands = rings[0]!.cuts.length - 1;
  for (let j = 0; j < bands; j++) {
    const widths = rings.map((r) => r.cuts[j + 1]! - r.cuts[j]!);
    const m = Math.max(1, Math.ceil(Math.max(...widths) / step));
    const cols = rings.map((r, k) =>
      Array.from({ length: m + 1 }, (_, i) => pointAt(r.pts, accs[k]!, r.cuts[j]! + (widths[k]! * i) / m)),
    );
    // Runs of intervals k0..k (rings k0..k + 1) of one material; intervals where the band has no width are left out.
    const key = (k: number) => (widths[k]! < 1e-4 && widths[k + 1]! < 1e-4 ? null : paint(j, k));
    let k0 = 0;
    for (let k = 0; k + 1 < rings.length; k++) {
      const material = key(k0);
      if (k + 2 < rings.length && key(k + 1) === material) continue;
      // Glass joins the glass of the windows (one mesh, see tools/model/e259/sides.ts).
      if (material) {
        const mesh = material === 'glass' ? 'decal1_glass' : material;
        for (const mirror of [false, true]) parts.add(material, grid(cols.slice(k0, k + 2), mirror), mesh);
      }
      k0 = k + 1;
    }
  }
  // Underside: the bottom edge from the right half to its mirror.
  const bottom = rings.map((r) => {
    const [x, y, z] = r.pts[0]!;
    return { pts: [[-x, y], [x, y]] as [number, number][], z };
  });
  parts.add('underfloor', loft(bottom, false));
}
