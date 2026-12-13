import { describe, expect, it } from 'vitest';
import { fitDistance, parseView, viewDirection } from './views.ts';

describe('viewer views', () => {
  it('falls back to the quarter view', () => {
    expect(parseView('side')).toBe('side');
    expect(parseView(null)).toBe('quarter');
    expect(parseView('top')).toBe('quarter');
  });

  it('returns unit directions', () => {
    for (const view of ['front', 'side', 'quarter'] as const) {
      expect(Math.hypot(...viewDirection(view))).toBeCloseTo(1, 12);
    }
  });

  it('backs off further when the screen is narrow', () => {
    const wide = fitDistance(10, 40, 2);
    const narrow = fitDistance(10, 40, 0.5);
    expect(wide).toBeCloseTo(10 / Math.sin((20 * Math.PI) / 180), 9);
    expect(narrow).toBeGreaterThan(wide);
  });
});
