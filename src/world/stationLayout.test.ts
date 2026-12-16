import { describe, expect, it } from 'vitest';
import { nearStairs, stairwells } from './platformFurnitureLayout.ts';
import { loadRoute } from './route.ts';
import { canopyLayout, CANOPY_END_GAP_M, COLUMN_SPACING_M, directionOf, signFaces } from './stationLayout.ts';

const route = loadRoute();

describe('canopy layout', () => {
  it('covers the platform except its ends, columns evenly spaced and clear of the stairwells', () => {
    for (const p of route.platforms) {
      const c = canopyLayout(p);
      expect(c.s0).toBe(p.s0 + CANOPY_END_GAP_M);
      expect(c.s1).toBe(p.s1 - CANOPY_END_GAP_M);
      expect(c.columns[0]!).toBeGreaterThan(c.s0);
      expect(c.columns.at(-1)!).toBeLessThan(c.s1);
      // Evenly spaced, except that the roof spans each stairwell without a column.
      for (let i = 1; i < c.columns.length; i++) {
        const gap = c.columns[i]! - c.columns[i - 1]!;
        expect(gap).toBeGreaterThan(COLUMN_SPACING_M * 0.9);
        if (!stairwells(p).some((w) => w.s0 > c.columns[i - 1]! && w.s1 < c.columns[i]!)) expect(gap).toBeLessThan(COLUMN_SPACING_M * 1.1);
      }
      for (const w of stairwells(p)) expect(c.columns.some((s) => s > w.s0 - 0.5 && s < w.s1 + 0.5)).toBe(false);
      for (const b of c.benches) expect(nearStairs(p, b, 3)).toBe(false);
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

describe('track sign directions', () => {
  it('names the next two stations in each direction', () => {
    expect(directionOf(route, 0, true).map((s) => s.nameJa)).toEqual(['花見坂', '青葉町']);
    expect(directionOf(route, 2, true).map((s) => s.nameJa)).toEqual(['若松']);
    expect(directionOf(route, 2, false).map((s) => s.nameJa)).toEqual(['花見坂', '千代橋']);
    expect(directionOf(route, 0, false)).toEqual([]);
  });
});
