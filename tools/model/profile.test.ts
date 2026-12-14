import { describe, expect, it } from 'vitest';
import { BODY_BOTTOM_M, BODY_WIDTH_M, SIDE_TAPER_M } from '../../src/sim/e235Body.ts';
import { MASK_BOTTOM_CORNER_M, MASK_BOTTOM_M, MASK_TOP_CORNER_M } from '../../src/sim/e235Front.ts';
import { archedOutline } from './outline.ts';
import { bodySection, taperInset } from './profile.ts';

describe('body section with the narrowing lower side', () => {
  it('interpolates the taper table and is vertical above it', () => {
    expect(taperInset(SIDE_TAPER_M, 1.0)).toBeCloseTo(0.11, 6);
    expect(taperInset(SIDE_TAPER_M, 1.05)).toBeCloseTo(0.1, 6);
    expect(taperInset(SIDE_TAPER_M, 1.7)).toBe(0);
    expect(taperInset(SIDE_TAPER_M, 2.5)).toBe(0);
    expect(taperInset([], 1.0)).toBe(0);
  });

  it('is full width only above the narrowing', () => {
    const s = bodySection();
    expect(s.halfWidth).toBeCloseTo(BODY_WIDTH_M / 2, 6);
    expect(s.closed[1]).toEqual([s.sideX(BODY_BOTTOM_M), BODY_BOTTOM_M]);
    expect(s.sideX(BODY_BOTTOM_M)).toBeLessThan(BODY_WIDTH_M / 2 - 0.1);
    expect(Math.max(...s.closed.map((p) => p[0]))).toBeCloseTo(BODY_WIDTH_M / 2, 6);
    for (const [x, y] of s.closed) expect(Math.abs(x)).toBeLessThanOrEqual(s.sideX(y) + 1e-9);
  });

  it('gives the body end and the front outline the same point count (mask morph)', () => {
    const s = bodySection();
    const crown = s.heightAt(0);
    const section = archedOutline({ halfWidth: s.halfWidth, crown, bottom: s.bottom, topCorner: 0.15, bottomCorner: 0.001 });
    const front = archedOutline({
      halfWidth: s.halfWidth,
      crown,
      bottom: MASK_BOTTOM_M,
      topCorner: MASK_TOP_CORNER_M,
      bottomCorner: MASK_BOTTOM_CORNER_M,
      flatTop: true,
    });
    expect(front.length).toBe(section.length);
    expect(Math.min(...front.map((p) => p[1]))).toBeCloseTo(MASK_BOTTOM_M, 6);
  });

  it('gives the front a straight top (photo U2), unlike the roof arc', () => {
    const crown = 3.62;
    const flat = archedOutline({ halfWidth: 1.4, crown, bottom: 2, topCorner: 0.36, tapered: false, flatTop: true });
    const arched = archedOutline({ halfWidth: 1.4, crown, bottom: 2, topCorner: 0.36, tapered: false });
    const heightAt = (pts: [number, number][], x: number) => Math.max(...pts.filter((p) => Math.abs(p[0] - x) < 0.06).map((p) => p[1]));
    expect(heightAt(flat, 0.9)).toBeCloseTo(crown, 3);
    expect(heightAt(arched, 0.9)).toBeLessThan(crown - 0.05);
  });
});
