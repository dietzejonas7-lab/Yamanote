import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  E259_BODY_WIDTH_M,
  E259_CAB_CAR_LENGTH_M,
  E259_MIDDLE_CAR_LENGTH_M,
  E259_PANTOGRAPH_LOWERED_M,
  E259_ROOF_TOP_M,
} from '../../../src/sim/e259.ts';
import { buildE259CabCar, buildE259MiddleCar } from './cars.ts';

describe('E259 models', () => {
  it('have the real outer dimensions', () => {
    const cab = new Box3().setFromObject(buildE259CabCar(true, 'kuro'));
    expect(cab.max.z - cab.min.z).toBeCloseTo(E259_CAB_CAR_LENGTH_M, 2);
    expect(cab.max.y).toBeCloseTo(E259_ROOF_TOP_M, 2);
    // Width over the door leaves standing a few mm proud of the body.
    expect(cab.max.x - cab.min.x).toBeGreaterThan(E259_BODY_WIDTH_M);
    expect(cab.max.x - cab.min.x).toBeLessThan(E259_BODY_WIDTH_M + 0.04);
    const middle = new Box3().setFromObject(buildE259MiddleCar(-1, 0, 'moha'));
    expect(middle.max.z - middle.min.z).toBeCloseTo(E259_MIDDLE_CAR_LENGTH_M, 2);
  });

  it('puts the folded pantograph about at its real height', () => {
    const motor = new Box3().setFromObject(buildE259MiddleCar(1, 2, 'moha259-500'));
    expect(Math.abs(motor.max.y - E259_PANTOGRAPH_LOWERED_M)).toBeLessThan(0.03);
  });
});
