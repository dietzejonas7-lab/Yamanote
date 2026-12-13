import { describe, expect, it } from 'vitest';
import { DOOR_LEAVES_WIDTH_M } from './e235Body.ts';
import { cabCarSide, middleCarSide, type SideLayout } from './e235Side.ts';

function checkLayout(layout: SideLayout): void {
  for (const w of layout.windows) {
    expect(w.u0).toBeGreaterThan(0);
    expect(w.u1).toBeLessThan(layout.length);
    expect(w.u1).toBeGreaterThan(w.u0);
    for (const d of layout.doors) {
      const clear = w.u1 < d - DOOR_LEAVES_WIDTH_M / 2 || w.u0 > d + DOOR_LEAVES_WIDTH_M / 2;
      expect(clear, `window ${w.u0}–${w.u1} vs door ${d}`).toBe(true);
    }
  }
}

describe('E235 side layout', () => {
  it('keeps the windows of a middle car clear of the doors', () => {
    const layout = middleCarSide();
    expect(layout.windows).toHaveLength(5);
    checkLayout(layout);
  });

  it('puts the cab car doors at the middle-car places except the first one', () => {
    const layout = cabCarSide();
    const middle = middleCarSide().doors;
    expect(layout.doors.slice(0, 3).map((d) => d.toFixed(2))).toEqual(middle.slice(0, 3).map((d) => d.toFixed(2)));
    // Door 1 behind the cab is 3.66 m from door 2 instead of 4.94 m.
    expect(layout.doors[3]! - layout.doors[2]!).toBeCloseTo(3.66, 2);
    checkLayout(layout);
  });
});
