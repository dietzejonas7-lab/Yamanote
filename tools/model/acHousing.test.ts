import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import * as E from '../../src/sim/e235Equipment.ts';
import { FAN_TOP_M, coverSection, endZ, endRibs, fanSection, halfWidthAt, housingEnd, type HousingPart } from './acHousing.ts';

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

  it('rounds the ends from the side wall up to the top over the end run', () => {
    expect(endZ(fanPart, E.AC_SIDE_TOP_M)).toBeCloseTo(fanPart.z0, 6);
    expect(endZ(fanPart, FAN_TOP_M)).toBeCloseTo(fanPart.z0 + E.AC_END_SLOPE_M, 6);
    expect(endZ(cover, E.AC_TOP_M)).toBeCloseTo(cover.z1 - E.AC_END_SLOPE_M, 6);
    expect(endZ(cover, FOOT)).toBeCloseTo(cover.z1, 6);
  });

  it('turns the rounded ends away from the unit at the wall and up at the top', () => {
    for (const p of [fanPart, cover]) {
      const n = housingEnd(p)[1]!.getAttribute('normal');
      const bottom = new Vector3(n.getX(0), n.getY(0), n.getZ(0));
      const last = n.count - 1;
      const topN = new Vector3(n.getX(last), n.getY(last), n.getZ(last));
      expect(Math.sign(bottom.z)).toBe(-p.dir);
      expect(Math.abs(bottom.z)).toBeGreaterThan(0.7);
      expect(topN.y).toBeGreaterThan(0.7);
    }
  });

  it('lays the ribs across the rounded end, inside its outline', () => {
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
