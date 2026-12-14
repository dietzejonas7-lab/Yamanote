import { describe, expect, it } from 'vitest';
import { CAR_COUNT, MOTOR_CARS } from './e235.ts';
import { FORMATION } from './e235Formation.ts';

describe('E235-0 formation', () => {
  it('runs from car 11 (front of the inner loop) to car 1, 6M5T', () => {
    expect(FORMATION.map((c) => c.number)).toEqual(Array.from({ length: CAR_COUNT }, (_, i) => CAR_COUNT - i));
    expect(FORMATION[0]!.type).toBe('kuha235');
    expect(FORMATION.at(-1)!.type).toBe('kuha234');
    expect(FORMATION.filter((c) => c.type.startsWith('moha'))).toHaveLength(MOTOR_CARS);
    expect(FORMATION.filter((c) => c.twoPantographs)).toHaveLength(1);
  });
});
