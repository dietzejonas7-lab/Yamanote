/**
 * Deterministic random numbers for the invented city: the same seed always
 * gives the same city, so chunks can be rebuilt in any order. Engine-free.
 */

export type Rand = () => number;

/** mulberry32: small, fast, good enough for layout choices. */
export function mulberry32(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed from a few numbers (e.g. side, row, block). */
export function seedOf(...parts: number[]): number {
  let h = 2166136261;
  for (const p of parts) {
    h ^= Math.round(p * 16) | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
  }
  return h >>> 0;
}

export function between(r: Rand, a: number, b: number): number {
  return a + (b - a) * r();
}

export function intBetween(r: Rand, a: number, b: number): number {
  return Math.floor(between(r, a, b + 1 - 1e-9));
}

export function pick<T>(r: Rand, list: readonly T[]): T {
  return list[Math.min(list.length - 1, Math.floor(r() * list.length))]!;
}

/** One key of `weights`, chosen with probability proportional to its weight. */
export function weighted<K extends string>(r: Rand, weights: Partial<Record<K, number>>): K {
  const entries = Object.entries(weights) as [K, number][];
  const total = entries.reduce((sum, [, w]) => sum + Math.max(0, w), 0);
  let x = r() * total;
  for (const [k, w] of entries) {
    x -= Math.max(0, w);
    if (x < 0) return k;
  }
  return entries[entries.length - 1]![0];
}
