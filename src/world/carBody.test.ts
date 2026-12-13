import { describe, expect, it } from 'vitest';
import {
  BOGIE_CENTRE_DISTANCE_M,
  CAB_EYE_BEHIND_FRONT_M,
  CAB_EYE_HEIGHT_M,
  FRONT_TO_BOGIE_M,
} from '../sim/e235.ts';
import { cabView, type CabView } from './carBody.ts';
import { createTrackPath } from './trackPath.ts';

const view = (): CabView => ({ x: 0, y: 0, z: 0, dx: 0, dz: 0 });

describe('cabView', () => {
  it('sits on the centreline and looks along a straight track', () => {
    // Eastbound straight, 200 m.
    const n = 201;
    const path = createTrackPath({
      x: Array.from({ length: n }, (_, i) => i),
      z: new Array<number>(n).fill(0),
      stepM: 1,
      length: 200,
    });
    const v = cabView(path, 100, view());
    expect(v.x).toBeCloseTo(100 - CAB_EYE_BEHIND_FRONT_M, 9);
    expect(v.z).toBeCloseTo(0, 9);
    expect(v.y).toBeCloseTo(CAB_EYE_HEIGHT_M, 9);
    expect(v.dx).toBeCloseTo(1, 9);
    expect(v.dz).toBeCloseTo(0, 9);
  });

  it('follows the bogie chord in a curve: tangent at the chord middle, eye outside the curve', () => {
    // Left-hand circle of radius 300 m around the origin, starting at (300, 0) heading north.
    const R = 300;
    const length = 600;
    const x: number[] = [];
    const z: number[] = [];
    for (let s = 0; s <= length; s++) {
      x.push(R * Math.cos(s / R));
      z.push(-R * Math.sin(s / R));
    }
    const path = createTrackPath({ x, z, stepM: 1, length });
    const sFront = 300;
    const v = cabView(path, sFront, view());
    // Chord between the bogies is parallel to the tangent halfway between them.
    const mid = (sFront - FRONT_TO_BOGIE_M - BOGIE_CENTRE_DISTANCE_M / 2) / R;
    expect(v.dx).toBeCloseTo(-Math.sin(mid), 4);
    expect(v.dz).toBeCloseTo(-Math.cos(mid), 4);
    // The eye is on the chord line beyond the front bogie, i.e. outside the circle.
    expect(Math.hypot(v.x, v.z)).toBeGreaterThan(R);
    expect(Math.hypot(v.x, v.z) - R).toBeLessThan(0.1);
  });
});
