import { describe, expect, it } from 'vitest';
import routeJson from '../../data/processed/route-tokyo-akihabara.json';
import type { RouteData } from './routeData.ts';
import { createTrackPath } from './trackPath.ts';

describe('createTrackPath', () => {
  // A northbound straight of 2.5 m sampled every metre (last sample at the end).
  const path = createTrackPath({ x: [0, 0, 0, 0], z: [0, -1, -2, -2.5], stepM: 1, length: 2.5 });

  it('interpolates positions along s, including the shorter last segment', () => {
    expect(path.sample(1.5)).toMatchObject({ x: 0, z: -1.5 });
    expect(path.sample(2.25).z).toBeCloseTo(-2.25, 9);
  });

  it('extends the end tangents beyond the track ends', () => {
    expect(path.sample(12.5)).toMatchObject({ x: 0, dz: -1 });
    expect(path.sample(12.5).z).toBeCloseTo(-12.5, 9);
    expect(path.sample(-5).z).toBeCloseTo(5, 9);
  });

  it('returns a unit heading pointing north (-z)', () => {
    const p = path.sample(1.2);
    expect(p.dx).toBeCloseTo(0, 9);
    expect(p.dz).toBeCloseTo(-1, 9);
  });
});

describe('processed route data', () => {
  const route = routeJson as RouteData;
  const path = createTrackPath(route);

  it('has the three stations in travel order inside the track', () => {
    expect(route.stations.map((s) => s.id)).toEqual(['JY01', 'JY02', 'JY03']);
    const stops = route.stations.map((s) => s.stopS);
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
    for (const s of stops) {
      expect(s).toBeGreaterThan(0);
      expect(s).toBeLessThan(route.length);
    }
  });

  it('is a contiguous chain of straights, transitions and arcs within the fit tolerance', () => {
    const a = route.alignment;
    expect(a.maxDeviationM).toBeLessThanOrEqual(a.toleranceM);
    let s = 0;
    for (const e of a.elements) {
      expect(e.s0).toBeCloseTo(s, 1);
      if (e.kind !== 'transition') expect(e.k0).toBe(e.k1);
      s = e.s0 + e.length;
    }
    expect(s).toBeCloseTo(route.length, 1);
  });

  it('is continuous: 1 m samples are 1 m apart and the heading turns smoothly', () => {
    let prev = path.sample(0);
    for (let s = 1; s <= route.length; s += 1) {
      const p = path.sample(s);
      expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBeCloseTo(1, 2);
      const turn = Math.acos(Math.min(1, p.dx * prev.dx + p.dz * prev.dz));
      expect(turn).toBeLessThan(0.01); // < 0.6° per metre (radius > 100 m)
      prev = p;
    }
  });
});
