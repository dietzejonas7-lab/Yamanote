import { describe, expect, it } from 'vitest';
import { loadRoute } from './route.ts';
import { canopyLayout, CANOPY_END_GAP_M, COLUMN_SPACING_M, signFaces } from './stationLayout.ts';

const route = loadRoute();

describe('canopy layout', () => {
  it('covers the platform except its ends, with evenly spaced columns inside the roof', () => {
    for (const p of route.platforms) {
      const c = canopyLayout(p);
      expect(c.s0).toBe(p.s0 + CANOPY_END_GAP_M);
      expect(c.s1).toBe(p.s1 - CANOPY_END_GAP_M);
      expect(c.columns[0]!).toBeGreaterThan(c.s0);
      expect(c.columns.at(-1)!).toBeLessThan(c.s1);
      for (let i = 1; i < c.columns.length; i++) {
        expect(c.columns[i]! - c.columns[i - 1]!).toBeGreaterThan(COLUMN_SPACING_M * 0.9);
        expect(c.columns[i]! - c.columns[i - 1]!).toBeLessThan(COLUMN_SPACING_M * 1.1);
      }
      expect(c.left).toBeLessThan(p.left);
      expect(c.right).toBeGreaterThan(p.right);
      expect(c.signs.length).toBeGreaterThanOrEqual(3);
      for (const s of c.signs) expect(c.columns.some((x) => Math.abs(x - s) < 0.1)).toBe(false);
    }
  });
});

describe('station sign faces', () => {
  it('names the next station on the viewer’s left when the face looks to our left', () => {
    const [l, r] = signFaces(route, 1);
    expect(l.left?.id).toBe('JY03');
    expect(l.right?.id).toBe('JY01');
    expect(r.left?.id).toBe('JY01');
    expect(r.right?.id).toBe('JY03');
  });

  it('names the planned station beyond the end of the line', () => {
    const [l] = signFaces(route, route.stations.length - 1);
    expect(l.left?.nameJa).toBe('若松');
    expect(signFaces(route, 0)[0].right).toBeUndefined();
  });
});
