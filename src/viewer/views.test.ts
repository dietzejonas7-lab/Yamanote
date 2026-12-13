import { describe, expect, it } from 'vitest';
import { frameView, parseCamera, parseView, viewDirection } from './views.ts';

const MIN: [number, number, number] = [-1.475, 0, -10];
const MAX: [number, number, number] = [1.475, 4, 10];

describe('viewer views', () => {
  it('falls back to the quarter view', () => {
    expect(parseView('side')).toBe('side');
    expect(parseView('detail')).toBe('detail');
    expect(parseView(null)).toBe('quarter');
    expect(parseView('top')).toBe('quarter');
  });

  it('returns unit directions', () => {
    for (const view of ['front', 'side', 'quarter', 'detail', 'rear'] as const) {
      expect(Math.hypot(...viewDirection(view))).toBeCloseTo(1, 12);
    }
  });

  it('keeps the camera in front of the car and backs off on narrow screens', () => {
    expect(frameView(MIN, MAX, 'front', 40, 2).distance).toBeGreaterThan(10);
    const wide = frameView(MIN, MAX, 'side', 40, 2);
    const narrow = frameView(MIN, MAX, 'side', 40, 0.5);
    expect(narrow.distance).toBeGreaterThan(wide.distance);
  });

  it('frames only the front end in the detail view', () => {
    const detail = frameView(MIN, MAX, 'detail', 40, 0.5);
    const quarter = frameView(MIN, MAX, 'quarter', 40, 0.5);
    expect(detail.target[2]).toBeGreaterThan(7);
    expect(detail.distance).toBeLessThan(quarter.distance);
    expect(frameView(MIN, MAX, 'rear', 40, 0.5).target[2]).toBeLessThan(-7);
  });
});

describe('free camera parameter', () => {
  it('reads position, target and an optional field of view', () => {
    expect(parseCamera('8,1.2,16,0,1.8,9.8')).toEqual({ position: [8, 1.2, 16], target: [0, 1.8, 9.8] });
    expect(parseCamera('8,1.2,16,0,1.8,9.8,33')?.fov).toBe(33);
  });

  it('ignores missing or malformed values', () => {
    expect(parseCamera(null)).toBeNull();
    expect(parseCamera('1,2,3')).toBeNull();
    expect(parseCamera('1,2,3,4,5,x')).toBeNull();
  });
});
