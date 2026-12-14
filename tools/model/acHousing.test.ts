import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import * as E from '../../src/sim/e235Equipment.ts';
import { FAN_TOP_M, coverSection, endPlaneZ, endRibs, fanSection, halfWidthAt, housingEnd, type HousingPart } from './acHousing.ts';

const FOOT = 3.47;
const fanPart: HousingPart = { sec: fanSection(FOOT), z0: -2.5, z1: 0.2, dir: 1 };
const cover: HousingPart = { sec: coverSection(FOOT), z0: 0.2, z1: 2.5, dir: -1 };

describe('air-conditioning housing', () => {
  it('keeps the fan part inside the cover, so the cover shows a step at the seam', () => {
    for (let y = FOOT + 0.01; y < FAN_TOP_M; y += 0.01) {
      expect(halfWidthAt(fanPart.sec, y)).toBeLessThan(halfWidthAt(cover.sec, y));
    }
    expect(FAN_TOP_M).toBeLessThan(E.AC_TOP_M);
  });

  it('slopes the ends from the side wall up to the top over the slope run', () => {
    expect(endPlaneZ(fanPart, E.AC_SIDE_TOP_M)).toBeCloseTo(fanPart.z0, 6);
    expect(endPlaneZ(fanPart, FAN_TOP_M)).toBeCloseTo(fanPart.z0 + E.AC_END_SLOPE_M, 6);
    expect(endPlaneZ(cover, E.AC_TOP_M)).toBeCloseTo(cover.z1 - E.AC_END_SLOPE_M, 6);
    expect(endPlaneZ(cover, FOOT)).toBeCloseTo(cover.z1, 6);
  });

  it('turns the inclined end faces up and away from the unit', () => {
    for (const p of [fanPart, cover]) {
      const face = housingEnd(p)[1]!;
      const n = face.getAttribute('normal');
      const v = new Vector3(n.getX(0), n.getY(0), n.getZ(0));
      expect(v.y).toBeGreaterThan(0.5);
      expect(Math.sign(v.z)).toBe(-p.dir);
    }
  });

  it('lays the ribs across the inclined end, inside its outline', () => {
    for (const p of [fanPart, cover]) {
      const ribs = endRibs(p);
      expect(ribs).toHaveLength(E.AC_END_RIBS);
      for (const g of ribs) {
        g.computeBoundingBox();
        const box = g.boundingBox!;
        const yMid = (box.min.y + box.max.y) / 2;
        expect(box.max.x).toBeLessThan(halfWidthAt(p.sec, yMid));
        expect(box.min.y).toBeGreaterThan(E.AC_SIDE_TOP_M);
        expect(box.max.y).toBeLessThan(E.AC_TOP_M);
        expect(box.min.z).toBeGreaterThan(p.z0 - 0.02);
        expect(box.max.z).toBeLessThan(p.z1 + 0.02);
      }
    }
  });
});
