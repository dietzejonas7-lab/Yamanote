/**
 * Builds an alignment chain from its tangent lines, the way a railway
 * alignment is set out: consecutive straights meet at an intersection point
 * (PI); each corner gets a symmetric curve transition – arc – transition
 * that touches both straights. Curves that would overlap are shrunk.
 */
import { advance, type Chain, type Element } from './alignGeom.ts';
import type { P2 } from './geom.ts';

/** Point on a straight and its heading (see alignGeom.ts). */
export interface TangentLine {
  x: number;
  z: number;
  phi: number;
}

export interface CurveSize {
  /** Arc radius (positive; the side follows from the deflection). */
  radius: number;
  /** Length of each of the two transitions. */
  transition: number;
}

const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const dir = (phi: number) => ({ x: Math.cos(phi), z: -Math.sin(phi) });

/** Intersection of two lines (assumed not parallel). */
export function intersect(a: TangentLine, b: TangentLine): P2 {
  const da = dir(a.phi);
  const db = dir(b.phi);
  const den = da.x * db.z - da.z * db.x;
  const t = ((b.x - a.x) * db.z - (b.z - a.z) * db.x) / den;
  return { x: a.x + da.x * t, z: a.z + da.z * t };
}

/**
 * Distance from the PI to where the curve leaves the straight, for a
 * symmetric clothoid–arc–clothoid with deflection |delta|.
 */
export function tangentLength(size: CurveSize, delta: number): number {
  const { radius: R, transition: lt } = size;
  const d = Math.abs(delta);
  if (lt <= 0) return R * Math.tan(d / 2);
  // End of the transition in its own frame (x along the straight, y towards the centre).
  const end = advance({ x: 0, z: 0, phi: 0 }, { length: lt, k0: 0, k1: 1 / R }, lt);
  const tau = lt / (2 * R);
  const shift = -end.z - R * (1 - Math.cos(tau));
  const k = end.x - R * Math.sin(tau);
  return (R + shift) * Math.tan(d / 2) + k;
}

/**
 * Chain from `lines` (in travel order) with a curve at every corner.
 * Returns null if the lines do not meet in travel order.
 */
export function chainFromTangents(
  lines: readonly TangentLine[],
  sizes: readonly CurveSize[],
  startPt: P2,
  endPt: P2,
): Chain | null {
  const m = lines.length - 1;
  const deltas = lines.slice(1).map((l, k) => wrap(l.phi - lines[k]!.phi));
  const pis = lines.slice(1).map((l, k) => intersect(lines[k]!, l));
  const along = (p: P2, q: P2, phi: number) => (q.x - p.x) * Math.cos(phi) - (q.z - p.z) * Math.sin(phi);
  const first = lines[0]!;
  // Usable length of every straight between its two ends (PI or chain end).
  const avail: number[] = [];
  for (let j = 0; j <= m; j++) {
    const a = j === 0 ? startPt : pis[j - 1]!;
    const b = j === m ? endPt : pis[j]!;
    avail.push(along(a, b, lines[j]!.phi));
  }
  if (avail.some((v, j) => v <= 0 && !(m === 0 && j === 0))) return null;

  // Each curve, if needed, shrinks so that it fits on both of its straights.
  const sz = sizes.map((s, k) => {
    const lt = Math.min(s.transition, s.radius * Math.abs(deltas[k]!));
    return { radius: s.radius, transition: lt };
  });
  for (let round = 0; round < 50; round++) {
    const ts = sz.map((s, k) => tangentLength(s, deltas[k]!));
    let ok = true;
    const scale = new Array<number>(m).fill(1);
    for (let j = 0; j <= m; j++) {
      const need = (j > 0 ? ts[j - 1]! : 0) + (j < m ? ts[j]! : 0);
      if (need <= avail[j]! + 1e-9) continue;
      ok = false;
      const f = (0.999 * avail[j]!) / need;
      if (j > 0) scale[j - 1] = Math.min(scale[j - 1]!, f);
      if (j < m) scale[j] = Math.min(scale[j]!, f);
    }
    if (ok) break;
    sz.forEach((s, k) => {
      s.radius *= scale[k]!;
      s.transition *= scale[k]!;
    });
  }

  const ts = sz.map((s, k) => tangentLength(s, deltas[k]!));
  const elements: Element[] = [];
  for (let j = 0; j <= m; j++) {
    const length = avail[j]! - (j > 0 ? ts[j - 1]! : 0) - (j < m ? ts[j]! : 0);
    elements.push({ kind: 'straight', length: Math.max(length, 0), kappa: 0 });
    if (j === m) break;
    const s = sz[j]!;
    const d = deltas[j]!;
    elements.push(
      { kind: 'transition', length: s.transition, kappa: 0 },
      { kind: 'arc', length: Math.max(s.radius * Math.abs(d) - s.transition, 0), kappa: Math.sign(d) / s.radius },
      { kind: 'transition', length: s.transition, kappa: 0 },
    );
  }
  // Start on the first straight, level with the start point.
  const u = dir(first.phi);
  const t0 = (startPt.x - first.x) * u.x + (startPt.z - first.z) * u.z;
  return { start: { x: first.x + u.x * t0, z: first.z + u.z * t0, phi: first.phi }, elements };
}
