import { describe, expect, it } from 'vitest';
import { CAR_COUNT, TRAIN_LENGTH_M } from './e235.ts';
import { DOORS_PER_SIDE } from './e235Body.ts';
import { CAB_FACE_BEHIND_END_M, trainDoorCentresFromFront } from './e235Doors.ts';

describe('train doors', () => {
  it('has four doors per car, in order, symmetric front to rear', () => {
    const d = trainDoorCentresFromFront();
    expect(d).toHaveLength(CAR_COUNT * DOORS_PER_SIDE);
    d.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(d[i]!));
    d.forEach((v, i) => expect(v + d[d.length - 1 - i]!).toBeCloseTo(TRAIN_LENGTH_M, 9));
    expect(CAB_FACE_BEHIND_END_M).toBeCloseTo(0.18, 9);
    expect(d[0]).toBeCloseTo(3.87, 9);
    expect(d[4]).toBeCloseTo(22.59, 9); // car 10: 20 + 0.25 + 2.34
  });
});
