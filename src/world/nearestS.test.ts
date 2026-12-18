import { describe, expect, it } from 'vitest';
import { nearestS } from './nearestS.ts';

// An L: 50 m north, then 50 m west (1 m samples).
const x = [...Array.from({ length: 51 }, () => 0), ...Array.from({ length: 50 }, (_, i) => -(i + 1))];
const z = [...Array.from({ length: 51 }, (_, i) => -i), ...Array.from({ length: 50 }, () => -50)];
const route = { x, z, stepM: 1, length: 100 };

describe('nearestS', () => {
  it('finds the nearest sample beside the track', () => {
    expect(nearestS(route, 20, -13)).toBe(13);
    expect(nearestS(route, -37, -80)).toBe(87);
  });

  it('clamps to the ends', () => {
    expect(nearestS(route, 0, 30)).toBe(0);
    expect(nearestS(route, -500, -50)).toBe(100);
  });
});
