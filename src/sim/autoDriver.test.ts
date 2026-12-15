import { describe, expect, it } from 'vitest';
import { AUTO_CRUISE_MS, autoDrive, createAutoDriver, requiredDecel } from './autoDriver.ts';
import { SIM_DT } from './fixedStep.ts';
import { createTrainState, stepTrain } from './train.ts';

function driveTo(target: number, maxSeconds = 300) {
  const st = createTrainState(0);
  const d = createAutoDriver(target);
  let changes = 0;
  let vmax = 0;
  let prev = d.notch;
  for (let t = 0; t < maxSeconds && d.phase !== 'stopped'; t += SIM_DT) {
    const n = autoDrive(d, st);
    if (n !== prev) changes++;
    prev = n;
    stepTrain(st, n, SIM_DT);
    vmax = Math.max(vmax, st.v);
  }
  return { st, d, changes, vmax };
}

describe('requiredDecel', () => {
  it('is v²/2d and zero at standstill', () => {
    expect(requiredDecel(20, 200)).toBeCloseTo(1, 12);
    expect(requiredDecel(0, 50)).toBe(0);
    expect(requiredDecel(5, 0)).toBe(Infinity);
  });
});

describe('autoDrive', () => {
  // Distances between the stops of the line (1050 m, 1250 m) and of the old Tokyo–Akihabara data.
  for (const dist of [1050, 1250, 1234.3, 757.8, 300, 120]) {
    it(`stops within 10 cm after ${dist} m`, () => {
      const { st, d, changes, vmax } = driveTo(dist);
      expect(d.phase).toBe('stopped');
      expect(Math.abs(st.s - dist)).toBeLessThan(0.1);
      expect(vmax).toBeLessThan(AUTO_CRUISE_MS + 1 / 3.6);
      expect(changes).toBeLessThan(20);
    });
  }
});
