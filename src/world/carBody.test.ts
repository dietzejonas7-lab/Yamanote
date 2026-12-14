import { describe, expect, it } from 'vitest';
import {
  BOGIE_CENTRE_DISTANCE_M,
  CAB_EYE_BEHIND_FRONT_M,
  CAB_EYE_HEIGHT_M,
  CAB_EYE_LATERAL_M,
  CAR_LENGTH_M,
  FRONT_TO_BOGIE_M,
} from '../sim/e235.ts';
import { cabView, emptyCabView, emptyCarFrame, rearEnd } from './carBody.ts';
import { FORMATION } from '../sim/e235Formation.ts';
import { createTrackPath, type TrackPath } from './trackPath.ts';

const view = emptyCabView;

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
    // Eastbound, left is north (−z).
    expect(v.z).toBeCloseTo(-CAB_EYE_LATERAL_M, 9);
    expect(v.y).toBeCloseTo(CAB_EYE_HEIGHT_M, 9);
    expect(v.dx).toBeCloseTo(1, 9);
    expect(v.dz).toBeCloseTo(0, 9);
    // Car frame: centre half a car behind the front end, model +x = left.
    expect(v.body.origin[0]).toBeCloseTo(100 - CAR_LENGTH_M / 2, 9);
    expect(v.body.left).toEqual([0, 0, -1]);
    expect(v.body.up[1]).toBeCloseTo(1, 9);
  });

  it('pitches the car frame with the gradient', () => {
    // Eastbound straight rising 20 ‰ (the route has no height profile yet).
    const path: TrackPath = {
      length: 200,
      sample: (s, out = { x: 0, y: 0, z: 0, dx: 0, dz: 0 }) => Object.assign(out, { x: s, y: 0.02 * s, z: 0, dx: 1, dz: 0 }),
    };
    const v = cabView(path, 100, view());
    const [fx, fy] = v.body.forward;
    expect(fy / fx).toBeCloseTo(0.02, 6);
    // Half the bogie distance back along the tilted axis: 6.9 m slant, not 6.9 m of s.
    expect(v.body.origin[1]).toBeCloseTo(0.02 * (100 - CAR_LENGTH_M / 2), 4);
    // Eye: up the tilted car axis, so slightly behind its upright position.
    expect(v.y).toBeCloseTo(v.body.origin[1] + fy * (CAR_LENGTH_M / 2 - CAB_EYE_BEHIND_FRONT_M) + CAB_EYE_HEIGHT_M * v.body.up[1], 9);
    expect(v.body.up[0]).toBeLessThan(0);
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
    // The centre line of the body beyond the front bogie lies outside the circle.
    const cx = v.x - v.dz * CAB_EYE_LATERAL_M;
    const cz = v.z + v.dx * CAB_EYE_LATERAL_M;
    expect(Math.hypot(cx, cz)).toBeGreaterThan(R);
    expect(Math.hypot(cx, cz) - R).toBeLessThan(0.1);
  });
});

describe('rearEnd', () => {
  it('is the last car, turned to face out of the rear end', () => {
    const n = 401;
    const path = createTrackPath({ x: Array.from({ length: n }, (_, i) => i), z: new Array<number>(n).fill(0), stepM: 1, length: 400 });
    const f = rearEnd(path, 300, emptyCarFrame());
    expect(f.origin[0]).toBeCloseTo(300 - (FORMATION.length - 0.5) * CAR_LENGTH_M, 9);
    expect(f.forward[0]).toBeCloseTo(-1, 9);
    expect(f.left).toEqual([-0, -0, 1]);
  });
});
