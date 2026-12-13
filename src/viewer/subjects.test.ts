import { describe, expect, it } from 'vitest';
import { CAR_LENGTH_M } from '../sim/e235.ts';
import { parseSubject, subjectCars } from './subjects.ts';

describe('viewer subjects', () => {
  it('falls back to the cab car', () => {
    expect(parseSubject('pair')).toBe('pair');
    expect(parseSubject(null)).toBe('kuha');
    expect(parseSubject('train')).toBe('kuha');
  });

  it('couples the pair one car length apart', () => {
    const cars = subjectCars('pair');
    expect(cars).toHaveLength(2);
    expect(cars[0]![1] - cars[1]![1]).toBe(CAR_LENGTH_M);
  });
});
