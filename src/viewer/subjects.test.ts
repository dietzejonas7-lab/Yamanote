import { describe, expect, it } from 'vitest';
import { CAR_LENGTH_M } from '../sim/e235.ts';
import { parseSubject, subjectCars } from './subjects.ts';

describe('viewer subjects', () => {
  it('falls back to the cab car', () => {
    expect(parseSubject('set')).toBe('set');
    expect(parseSubject('saha')).toBe('saha');
    expect(parseSubject('kuha234')).toBe('kuha234');
    expect(parseSubject('cab')).toBe('cab');
    expect(parseSubject(null)).toBe('kuha');
    expect(parseSubject('train')).toBe('kuha');
  });

  it('couples the three cars one car length apart', () => {
    const cars = subjectCars('set');
    expect(cars).toHaveLength(3);
    expect(cars[0]![1] - cars[1]![1]).toBe(CAR_LENGTH_M);
    expect(cars[1]![1] - cars[2]![1]).toBe(CAR_LENGTH_M);
  });
});
