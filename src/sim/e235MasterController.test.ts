import { describe, expect, it } from 'vitest';
import {
  MC_PIVOT_D_M,
  MC_PIVOT_Y_M,
  MC_PLATE_D_M,
  MC_SLOT_D_M,
  MC_STEM_M,
  masterHandleAngle,
  scaleMarkD,
} from './e235MasterController.ts';
import { DESK_SURFACE_M } from './e235Cab.ts';
import { EB_NOTCH, MAX_POWER_NOTCH } from './train.ts';

describe('master controller', () => {
  it('stands upright in N, leans to the front for brake and back for power', () => {
    expect(masterHandleAngle(0)).toBe(0);
    expect(masterHandleAngle(-3)).toBeGreaterThan(0);
    expect(masterHandleAngle(EB_NOTCH)).toBeGreaterThan(masterHandleAngle(-7));
    expect(masterHandleAngle(MAX_POWER_NOTCH)).toBeLessThan(masterHandleAngle(1));
    expect(masterHandleAngle(99)).toBe(masterHandleAngle(MAX_POWER_NOTCH));
  });

  it('keeps the stem inside the slot and the grip over the plate', () => {
    const below = DESK_SURFACE_M - MC_PIVOT_Y_M;
    for (const n of [EB_NOTCH, MAX_POWER_NOTCH]) {
      const a = masterHandleAngle(n);
      // d grows towards the back, a positive angle moves the top forward.
      const atSurface = MC_PIVOT_D_M - below * Math.tan(a);
      expect(atSurface).toBeGreaterThan(MC_SLOT_D_M[0]);
      expect(atSurface).toBeLessThan(MC_SLOT_D_M[1]);
      const top = MC_PIVOT_D_M - MC_STEM_M * Math.sin(a);
      expect(top).toBeGreaterThan(MC_PLATE_D_M[0] - 0.05);
      expect(top).toBeLessThan(MC_PLATE_D_M[1] + 0.05);
    }
  });

  it('puts the scale marks on the plate, EB in front', () => {
    expect(scaleMarkD(EB_NOTCH)).toBeLessThan(scaleMarkD(0));
    expect(scaleMarkD(EB_NOTCH)).toBeGreaterThan(MC_PLATE_D_M[0]);
    expect(scaleMarkD(MAX_POWER_NOTCH)).toBeLessThan(MC_PLATE_D_M[1]);
  });
});
