/**
 * Car order of an E235-0 eleven-car set, from the front of the inner loop
 * (car 11) to the rear (car 1). Source: ja.wikipedia „JR東日本E235系電車“,
 * formation table 0番台 (W235, read 14.12.2026): 6M5T.
 */
import { CAR_COUNT } from './e235.ts';

export type CarType = 'kuha235' | 'saha235' | 'moha235' | 'moha234' | 'saha234' | 'kuha234';

export interface FormationCar {
  /** Car number painted on the car, 11 = front of the inner loop. */
  number: number;
  type: CarType;
  /** モハE235 with two pantographs (one in reserve). */
  twoPantographs?: boolean;
}

export const FORMATION: readonly FormationCar[] = [
  { number: 11, type: 'kuha235' },
  { number: 10, type: 'saha235' },
  { number: 9, type: 'moha235' },
  { number: 8, type: 'moha234' },
  { number: 7, type: 'saha234' },
  { number: 6, type: 'moha235', twoPantographs: true },
  { number: 5, type: 'moha234' },
  { number: 4, type: 'saha235' },
  { number: 3, type: 'moha235' },
  { number: 2, type: 'moha234' },
  { number: 1, type: 'kuha234' },
];

if (FORMATION.length !== CAR_COUNT) throw new Error('formation does not match CAR_COUNT');
