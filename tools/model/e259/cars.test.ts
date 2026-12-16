import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  E259_BODY_WIDTH_M,
  E259_CAB_CAR_LENGTH_M,
  E259_CAB_TOP_M,
  E259_MIDDLE_CAR_LENGTH_M,
  E259_PANTOGRAPH_LOWERED_M,
  E259_ROOF_TOP_M,
} from '../../../src/sim/e259.ts';
import { buildE259CabCar, buildE259MiddleCar } from './cars.ts';

describe('E259 models', () => {
  it('have the real outer dimensions', () => {
    const cab = new Box3().setFromObject(buildE259CabCar(true, 'kuro', 'クロE259-1'));
    expect(cab.max.z - cab.min.z).toBeCloseTo(E259_CAB_CAR_LENGTH_M, 2);
    // The cab canopy is the highest point of a cab car, the roof elsewhere is lower.
    expect(cab.max.y).toBeCloseTo(E259_CAB_TOP_M, 2);
    const middleCar = new Box3().setFromObject(buildE259MiddleCar(-1, 0, 'moha', 'モハE258-1'));
    expect(middleCar.max.y).toBeCloseTo(E259_ROOF_TOP_M, 2);
    // Width over the door leaves standing a few mm proud of the body.
    expect(cab.max.x - cab.min.x).toBeGreaterThan(E259_BODY_WIDTH_M);
    expect(cab.max.x - cab.min.x).toBeLessThan(E259_BODY_WIDTH_M + 0.04);
    expect(middleCar.max.z - middleCar.min.z).toBeCloseTo(E259_MIDDLE_CAR_LENGTH_M, 2);
  });

  it('puts the folded pantograph about at its real height', () => {
    const motor = new Box3().setFromObject(buildE259MiddleCar(1, 2, 'moha259-500', 'モハE259-501'));
    expect(Math.abs(motor.max.y - E259_PANTOGRAPH_LOWERED_M)).toBeLessThan(0.03);
  });
});
