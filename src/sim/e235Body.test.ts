import { describe, expect, it } from 'vitest';
import { CAR_LENGTH_M } from './e235.ts';
import { BODY_END_GAP_M, BODY_LENGTH_M, DOOR_CLEAR_WIDTH_M, DOOR_PITCH_M, doorCentres } from './e235Body.ts';

describe('E235 car body', () => {
  it('leaves 250 mm between body end and coupling plane', () => {
    expect(BODY_END_GAP_M).toBeCloseTo(0.25, 9);
    expect(BODY_LENGTH_M + 2 * BODY_END_GAP_M).toBeCloseTo(CAR_LENGTH_M, 9);
  });

  it('places the four doors symmetrically on the body', () => {
    const doors = doorCentres();
    expect(doors).toHaveLength(4);
    for (let i = 0; i < doors.length; i++) {
      expect(doors[i]! + doors[doors.length - 1 - i]!).toBeCloseTo(BODY_LENGTH_M, 6);
    }
    expect(DOOR_CLEAR_WIDTH_M).toBeLessThan(DOOR_PITCH_M);
  });
});
