import { describe, expect, it } from 'vitest';
import { LED_COLS, LED_ROWS } from '../sim/e235Led.ts';
import { ginkgoOutline, mapleOutline, novemberLeaves } from './ledFlowers.ts';

describe('November leaves', () => {
  it('scatters both kinds of leaf over the whole display, the same each time', () => {
    const a = novemberLeaves(0);
    expect(a).toEqual(novemberLeaves(0));
    expect(a.some((l) => l.kind === 'ginkgo')).toBe(true);
    expect(a.some((l) => l.kind === 'maple')).toBe(true);
    for (const l of a) {
      expect(l.x).toBeGreaterThanOrEqual(0);
      expect(l.x).toBeLessThanOrEqual(LED_COLS);
      expect(l.y).toBeGreaterThan(0);
      expect(l.y).toBeLessThan(LED_ROWS);
    }
    const xs = a.map((l) => l.x).sort((p, q) => p - q);
    expect(xs[0]!).toBeLessThan(0.1 * LED_COLS);
    expect(xs.at(-1)!).toBeGreaterThan(0.9 * LED_COLS);
  });

  it('moves the leaves between the two frames', () => {
    const [a, b] = [novemberLeaves(0), novemberLeaves(1)];
    a.forEach((l, i) => {
      expect(b[i]!.x).toBe(l.x);
      expect(b[i]!.angle).not.toBe(l.angle);
    });
  });

  it('draws leaf outlines of about unit size', () => {
    for (const pts of [ginkgoOutline(), mapleOutline()]) {
      const r = Math.max(...pts.map(([x, y]) => Math.hypot(x, y)));
      expect(r).toBeGreaterThan(0.9);
      expect(r).toBeLessThanOrEqual(1.05);
    }
  });
});
