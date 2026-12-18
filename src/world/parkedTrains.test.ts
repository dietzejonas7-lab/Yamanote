import { describe, expect, it } from 'vitest';
import { S209_CAR_LENGTH_M, S209_SET_LENGTH_M } from '../sim/s209.ts';
import { PARKED_SIDING, s209Cars } from './parkedTrains.ts';
import { loadRoute } from './route.ts';
import { sideTrackEnd } from './sideTracks.ts';

describe('parked trains', () => {
  it('lines up the eight 209-500 cars behind the front, car 1 first, both cabs facing out', () => {
    const cars = s209Cars(1000);
    expect(cars.map((c) => c.model)).toEqual([
      's209-kuha.glb',
      's209-moha209.glb',
      's209-moha208.glb',
      's209-saha.glb',
      's209-saha.glb',
      's209-moha209.glb',
      's209-moha208.glb',
      's209-kuha.glb',
    ]);
    expect(cars[0]!.s).toBeCloseTo(1000 - S209_CAR_LENGTH_M / 2, 9);
    expect(cars.at(-1)!.s).toBeCloseTo(1000 - S209_SET_LENGTH_M + S209_CAR_LENGTH_M / 2, 9);
    expect(cars.map((c) => c.turned)).toEqual([false, false, false, false, false, false, false, true]);
    expect(S209_SET_LENGTH_M).toBe(160);
  });

  it('fits the set on the straight part of its siding, clear of the switch', () => {
    const route = loadRoute();
    const siding = route.sideTracks.find((t) => t.name === PARKED_SIDING)!;
    expect(siding).toBeDefined();
    const front = sideTrackEnd(siding) - 8;
    const rear = front - S209_SET_LENGTH_M;
    // The siding reaches its full offset 80 m after the switch.
    expect(rear).toBeGreaterThan(siding.s0 + 80);
    const full = siding.offsets.at(-1)!;
    expect(siding.offsets[Math.round(rear - siding.s0)]).toBeCloseTo(full, 6);
  });
});
