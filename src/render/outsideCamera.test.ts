import { describe, expect, it } from 'vitest';
import type { CarFrame } from '../world/carBody.ts';
import { clampOrbit, defaultOrbit, OUTSIDE_DIST_RANGE_M, orbitPose } from './outsideCamera.ts';

// Lead car heading north (−z): its left is west (−x).
const frame: CarFrame = { origin: [100, 10, 50], left: [-1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1] };

describe('outside camera', () => {
  it('looks at the lead car from ahead and from its left side', () => {
    const pos: [number, number, number] = [0, 0, 0];
    const target: [number, number, number] = [0, 0, 0];
    orbitPose({ azimuth: 0, pitch: 0, distance: 20 }, frame, pos, target);
    expect(pos[2]).toBeCloseTo(target[2] - 20, 6);
    expect(pos[0]).toBeCloseTo(target[0], 6);
    orbitPose({ azimuth: Math.PI / 2, pitch: 0, distance: 20 }, frame, pos, target);
    expect(pos[0]).toBeCloseTo(target[0] - 20, 6);
    expect(target[1]).toBeGreaterThan(frame.origin[1]);
  });

  it('starts above the track and keeps the distance in range', () => {
    const o = defaultOrbit();
    expect(o.pitch).toBeGreaterThan(0);
    o.distance = 1e6;
    clampOrbit(o);
    expect(o.distance).toBe(OUTSIDE_DIST_RANGE_M[1]);
  });
});
