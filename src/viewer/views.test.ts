import { describe, expect, it } from 'vitest';
import { frameView, parseView, viewDirection } from './views.ts';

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
