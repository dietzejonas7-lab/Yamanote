import { describe, expect, it } from 'vitest';
import { type Box2, CARRIER, COUPLER_FACE, COUPLER_FACE_TOP, COUPLER_HORN, COUPLER_PORTS_Y_M, COUPLER_RECESS, HANGER, SKIRT_STAY } from './e235Coupler.ts';
import { COUPLER_NOTCH_HALF_WIDTH_M, COUPLER_NOTCH_TOP_M, MASK_BOTTOM_M, SKIRT_CUT_BOTTOM, SKIRT_TOP_M } from './e235Front.ts';

const inside = ([x0, y0, x1, y1]: Box2, [a0, b0, a1, b1]: Box2) => x0 >= a0 && y0 >= b0 && x1 <= a1 && y1 <= b1;

describe('E235 coupler (photo U2)', () => {
  it('fits the coupler face into the cut-out of the mask', () => {
    expect(COUPLER_FACE[2]).toBeLessThan(COUPLER_NOTCH_HALF_WIDTH_M);
    expect(-COUPLER_FACE[0]).toBeLessThan(COUPLER_NOTCH_HALF_WIDTH_M);
    expect(COUPLER_FACE_TOP[3]).toBeLessThan(COUPLER_NOTCH_TOP_M);
    expect(inside(COUPLER_FACE_TOP, [COUPLER_FACE[0], COUPLER_FACE[3], COUPLER_FACE[2], 2])).toBe(true);
  });

  it('keeps recess, horn and ports on the face', () => {
    expect(inside(COUPLER_RECESS, COUPLER_FACE)).toBe(true);
    expect(inside(COUPLER_HORN, COUPLER_RECESS)).toBe(true);
    for (const y of COUPLER_PORTS_Y_M) expect(y < COUPLER_RECESS[1] || y > COUPLER_RECESS[3]).toBe(true);
  });

  it('hangs the carrier under the head and above the skirt cut-out', () => {
    expect(CARRIER.top).toBeGreaterThan(COUPLER_FACE[1]);
    expect(CARRIER.beamHalfWidth).toBeGreaterThan(COUPLER_FACE[2]);
    expect(CARRIER.bottom).toBeGreaterThan(SKIRT_CUT_BOTTOM[1]);
    expect(CARRIER.footHalfWidth).toBeLessThanOrEqual(SKIRT_CUT_BOTTOM[0] + 0.05);
  });

  it('puts hangers over the carrier feet and the stays on the skirt, all under the mask', () => {
    expect(HANGER.bodyBottomX[0]).toBeGreaterThan(CARRIER.legInner);
    expect(HANGER.bodyBottomX[1]).toBeLessThan(CARRIER.footHalfWidth);
    expect(HANGER.bodyBottom).toBeGreaterThan(CARRIER.footTop);
    expect(HANGER.plateY[1]).toBeLessThan(MASK_BOTTOM_M);
    expect(SKIRT_STAY.capY[1]).toBeLessThan(MASK_BOTTOM_M);
    expect(SKIRT_STAY.capY[0]).toBeGreaterThan(SKIRT_TOP_M);
  });
});
