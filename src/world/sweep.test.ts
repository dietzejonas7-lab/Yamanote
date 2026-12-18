import { describe, expect, it } from 'vitest';
import { bedProfile, boxProfile, capProfile, stations, sweepProfile } from './sweep.ts';
import { createTrackPath } from './trackPath.ts';

// Northbound straight: left = west (-x), up = +y.
const path = createTrackPath({ x: [0, 0, 0, 0, 0], z: [0, -1, -2, -3, -4], stepM: 1, length: 4 });

describe('stations', () => {
  it('covers the range inclusively with at most `step` spacing', () => {
    expect(stations(0, 4, 1)).toEqual([0, 1, 2, 3, 4]);
    expect(stations(0, 2.5, 1)).toEqual([0, 2.5 / 3, 5 / 3, 2.5]);
  });
});

describe('sweepProfile', () => {
  const g = sweepProfile(path, 0, 4, 1, boxProfile(0.5, 0.2, 0, -0.1), { x: 0, y: 0, z: 0 });

  it('produces 4 strips × 5 stations × 2 vertices and 4 × 4 quads', () => {
    expect(g.positions.length).toBe(4 * 5 * 2 * 3);
    expect(g.indices.length).toBe(4 * 4 * 6);
  });

  it('places the box left (west) of the centreline', () => {
    for (let i = 0; i < g.positions.length; i += 3) {
      expect(g.positions[i]).toBeLessThanOrEqual(-0.4 + 1e-6);
      expect(g.positions[i]).toBeGreaterThanOrEqual(-0.6 - 1e-6);
    }
  });

  it('winds every triangle so that its face normal matches the outward normal', () => {
    const p = (i: number) => [g.positions[i * 3]!, g.positions[i * 3 + 1]!, g.positions[i * 3 + 2]!];
    for (let t = 0; t < g.indices.length; t += 3) {
      const [a, b, c] = [p(g.indices[t]!), p(g.indices[t + 1]!), p(g.indices[t + 2]!)];
      const e1 = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
      const e2 = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
      const n = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
      const vi = g.indices[t]! * 3;
      const dot = n[0]! * g.normals[vi]! + n[1]! * g.normals[vi + 1]! + n[2]! * g.normals[vi + 2]!;
      expect(dot).toBeGreaterThan(0);
    }
  });

  it('has an upward top face', () => {
    // Strip 2 (top) of boxProfile: normals point up.
    const firstTopVertex = 2 * 5 * 2;
    expect(g.normals[firstTopVertex * 3 + 1]).toBeCloseTo(1, 9);
  });
});

describe('bed profile and caps', () => {
  const bed = bedProfile(2, -0.25, -0.65, 1.5);

  it('has a flat top and shoulders falling outwards at the given slope', () => {
    expect(bed).toEqual([
      [2.6, -0.65],
      [2, -0.25],
      [-2, -0.25],
      [-2.6, -0.65],
    ]);
  });

  it('closes the end with triangles facing along the track', () => {
    for (const facing of [1, -1] as const) {
      const g = capProfile(path, facing === 1 ? 4 : 0, bed, facing, { x: 0, y: 0, z: 0 });
      expect(g.indices.length).toBe(2 * 3);
      const p = (i: number) => [g.positions[i * 3]!, g.positions[i * 3 + 1]!, g.positions[i * 3 + 2]!];
      const [a, b, c] = [p(g.indices[0]!), p(g.indices[1]!), p(g.indices[2]!)];
      const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
      const v = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
      const nz = u[0]! * v[1]! - u[1]! * v[0]!;
      // Northbound: ahead is −z, so the end cap (facing +1) looks to −z, the start cap to +z.
      expect(Math.sign(nz)).toBe(-facing);
      expect(g.normals[2]).toBeCloseTo(-facing, 6);
    }
  });
});
