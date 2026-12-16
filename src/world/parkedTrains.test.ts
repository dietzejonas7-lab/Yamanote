import { describe, expect, it } from 'vitest';
import { E259_CAB_CAR_LENGTH_M, E259_SET_LENGTH_M } from '../sim/e259.ts';
import { NEX_SIDING, nexCars } from './parkedTrains.ts';
import { loadRoute } from './route.ts';
import { sideTrackEnd } from './sideTracks.ts';

describe('parked trains', () => {
  it('lines up the six E259 cars behind the front, Green car first, cab cars facing out', () => {
    const cars = nexCars(1000);
    expect(cars.map((c) => c.model)).toEqual([
      'e259-kuro259.glb',
      'e259-moha259-500.glb',
      'e259-moha258-500.glb',
      'e259-moha259.glb',
      'e259-moha258.glb',
      'e259-kuha258.glb',
    ]);
    expect(cars[0]!.s).toBeCloseTo(1000 - E259_CAB_CAR_LENGTH_M / 2, 9);
    expect(cars.at(-1)!.s).toBeCloseTo(1000 - E259_SET_LENGTH_M + E259_CAB_CAR_LENGTH_M / 2, 9);
    expect(cars.map((c) => c.turned)).toEqual([false, false, false, false, false, true]);
    expect(E259_SET_LENGTH_M).toBeCloseTo(124.86, 9);
  });

  it('fits the set on the straight part of its siding, clear of the switch', () => {
    const route = loadRoute();
    const siding = route.sideTracks.find((t) => t.name === NEX_SIDING)!;
    expect(siding).toBeDefined();
    const front = sideTrackEnd(siding) - 8;
    const rear = front - E259_SET_LENGTH_M;
    // The siding reaches its full offset 80 m after the switch.
    expect(rear).toBeGreaterThan(siding.s0 + 80);
    const full = siding.offsets.at(-1)!;
    expect(siding.offsets[Math.round(rear - siding.s0)]).toBeCloseTo(full, 6);
  });
});
