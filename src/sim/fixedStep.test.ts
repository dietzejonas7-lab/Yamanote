import { describe, expect, it } from 'vitest';
import { createFixedStepper, MAX_FRAME_SECONDS, SIM_DT } from './fixedStep.ts';

function run(frames: number[]) {
  let simTime = 0;
  const stepper = createFixedStepper((dt) => {
    simTime += dt;
  });
  const alphas = frames.map((f) => stepper.advance(f));
  return { stepper, simTime, alphas };
}

describe('createFixedStepper', () => {
  it('runs exactly 60 steps for one second of 60 Hz frames', () => {
    const { stepper, simTime } = run(new Array(60).fill(1 / 60));
    expect(stepper.stepCount).toBe(60);
    expect(simTime).toBeCloseTo(1, 9);
  });

  it('runs 60 steps for one second of 120 Hz frames', () => {
    const { stepper } = run(new Array(120).fill(1 / 120));
    expect(stepper.stepCount).toBe(60);
  });

  it('runs 60 steps for one second of 90 Hz frames', () => {
    const { stepper } = run(new Array(90).fill(1 / 90));
    expect(stepper.stepCount).toBe(60);
  });

  it('returns an interpolation alpha in [0, 1)', () => {
    const { alphas } = run([1 / 120, 1 / 120, 0.004, 0.03, 1 / 60]);
    for (const a of alphas) {
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(1);
    }
    expect(alphas[0]).toBeCloseTo(0.5, 6);
  });

  it('clamps long frames to MAX_FRAME_SECONDS', () => {
    const { stepper } = run([5]);
    expect(stepper.stepCount).toBe(Math.round(MAX_FRAME_SECONDS / SIM_DT));
  });

  it('ignores negative and non-finite frame times', () => {
    const { stepper } = run([-1, Number.NaN, Number.POSITIVE_INFINITY]);
    expect(stepper.stepCount).toBe(0);
  });

  it('rejects a non-positive step', () => {
    expect(() => createFixedStepper(() => {}, 0)).toThrow();
  });
});
