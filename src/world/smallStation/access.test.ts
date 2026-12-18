import { describe, expect, it } from 'vitest';
import type { PlatformData } from '../routeData.ts';
import { cutRect, MAX_RISER_M, shaftRect, smallAccess, UNDERPASS_AT_M, UNDERPASS_FLOOR_M, UNDERPASS_WIDTH_M } from './access.ts';
import type { SmallPlatform } from './layout.ts';
import { padRect } from './plaza.ts';

const platform = (id: string, left: number, right: number): PlatformData => ({ id, station: 'M01', tracks: id, s0: 100, s1: 330, left, right });
const p1: SmallPlatform = { platform: platform('1', -42.5, -48.5), side: -1, edge: -48.5, width: 6, forward: true };
const p2: SmallPlatform = { platform: platform('2', -55.5, -61.5), side: 1, edge: -55.5, width: 6, forward: false };

describe('small station access', () => {
  const u = smallAccess([p1, p2]);

  it('puts a stair in the middle of each platform and two behind the first', () => {
    expect(u.s).toBe(100 + UNDERPASS_AT_M);
    expect(u.flights.map((f) => f.centre)).toEqual([-45.5, -58.5, -39.2, -39.2]);
    expect(u.plaza).toMatchObject({ inner: -42.5, outer: -35.5, out: 1 });
  });

  it('brings every stair down to the underpass floor at its wall', () => {
    for (const f of u.flights) {
      expect(f.riser).toBeLessThanOrEqual(MAX_RISER_M);
      expect(f.top - f.steps * f.riser).toBeCloseTo(UNDERPASS_FLOOR_M, 9);
      expect(Math.abs(f.end - u.s)).toBeCloseTo(UNDERPASS_WIDTH_M / 2, 9);
      // it goes down towards the underpass
      expect(Math.sign(f.end - f.entry)).toBe(f.down);
    }
    expect(u.from).toBeLessThan(-58.5);
    expect(u.to).toBeGreaterThan(-39.2);
  });

  it('lays a tactile pad in front of every stair, outside its shaft', () => {
    for (const f of u.flights) {
      const pad = padRect(f);
      const shaft = shaftRect(f);
      expect(pad.s1 <= shaft.s0 || pad.s0 >= shaft.s1).toBe(true);
      expect(Math.min(Math.abs(pad.s0 - f.entry), Math.abs(pad.s1 - f.entry))).toBeLessThan(0.5);
    }
  });

  it('cuts holes out of a rectangle', () => {
    const r = { s0: 0, s1: 10, l0: 0, l1: 6 };
    const pieces = cutRect(r, [{ s0: 2, s1: 5, l0: 2, l1: 4 }]);
    const area = pieces.reduce((a, c) => a + (c.s1 - c.s0) * (c.l1 - c.l0), 0);
    expect(area).toBeCloseTo(60 - 6, 9);
    expect(cutRect(r, [])).toEqual([r]);
    expect(shaftRect(u.flights[0]!).l1 - shaftRect(u.flights[0]!).l0).toBeCloseTo(2, 9);
  });
});
