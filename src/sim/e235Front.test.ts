import { describe, expect, it } from 'vitest';
import { DIVIDER_M, WINDSCREEN_BOTTOM_M, WIPERS } from './e235Front.ts';

describe('E235 front wipers (photo U2)', () => {
  it('pivots below the windscreen, blades on the glass', () => {
    for (const w of WIPERS) {
      expect(w.pivot[1]).toBeLessThan(WINDSCREEN_BOTTOM_M);
      for (const [, y] of w.blade) {
        expect(y).toBeGreaterThan(WINDSCREEN_BOTTOM_M);
        expect(y).toBeLessThan(DIVIDER_M);
      }
    }
  });

  it('holds each blade at its arm tip, blades about 0.54 m long', () => {
    for (const { tip, blade } of WIPERS) {
      const [[ax, ay], [bx, by]] = blade;
      const len = Math.hypot(bx - ax, by - ay);
      expect(len).toBeGreaterThan(0.5);
      expect(len).toBeLessThan(0.58);
      // Distance of the tip from the blade line.
      const cross = Math.abs((bx - ax) * (tip[1] - ay) - (by - ay) * (tip[0] - ax)) / len;
      expect(cross).toBeLessThan(0.01);
      const t = ((tip[0] - ax) * (bx - ax) + (tip[1] - ay) * (by - ay)) / (len * len);
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThanOrEqual(1.001);
    }
  });
});
