import { describe, expect, it } from 'vitest';
import { LINE_MAX_SPEED_MS } from './e235.ts';
import { SIM_DT } from './fixedStep.ts';
import {
  clampNotch,
  createTrainState,
  EB_NOTCH,
  MAX_POWER_NOTCH,
  notchBrake,
  notchLabel,
  stepTrain,
  type Notch,
} from './train.ts';

function run(st: ReturnType<typeof createTrainState>, notch: Notch, seconds: number, grade = 0) {
  const steps = Math.round(seconds / SIM_DT);
  for (let i = 0; i < steps; i++) stepTrain(st, notch, SIM_DT, grade);
  return st;
}

function moving(kmh: number) {
  const st = createTrainState();
  st.v = kmh / 3.6;
  return st;
}

describe('notches', () => {
  it('labels P5…N…B7 and EB', () => {
    expect([5, 1, 0, -1, -7, EB_NOTCH].map(notchLabel)).toEqual(['P5', 'P1', 'N', 'B1', 'B7', 'EB']);
    expect(clampNotch(9)).toBe(MAX_POWER_NOTCH);
    expect(clampNotch(-20)).toBe(EB_NOTCH);
  });

  it('brakes harder with every notch, EB at least as hard as B7', () => {
    for (let n = 0; n > EB_NOTCH; n--) expect(notchBrake(n - 1)).toBeGreaterThan(notchBrake(n) - 1e-12);
    expect(notchBrake(-7) * 3.6).toBeCloseTo(4.2, 6);
  });
});

describe('stepTrain', () => {
  it('starts with about 3.0 km/h/s in P5', () => {
    const v = run(createTrainState(), MAX_POWER_NOTCH, 10).v * 3.6;
    // 30 km/h minus the controller lag (≈ 0.5 s × 3 km/h/s)
    expect(v).toBeGreaterThan(27.5);
    expect(v).toBeLessThan(29);
  });

  it('accelerates less in lower notches', () => {
    const p5 = run(createTrainState(), 5, 10).v;
    const p2 = run(createTrainState(), 2, 10).v;
    expect(p2).toBeLessThan(p5 * 0.5);
    expect(p2).toBeGreaterThan(p5 * 0.3);
  });

  it('reaches 80 km/h within a realistic time and loses acceleration with speed', () => {
    const st = createTrainState();
    let t = 0;
    let a40 = 0;
    while (st.v < 80 / 3.6 && t < 120) {
      stepTrain(st, MAX_POWER_NOTCH, SIM_DT);
      t += SIM_DT;
      if (a40 === 0 && st.v >= 40 / 3.6) a40 = st.a;
    }
    expect(t).toBeGreaterThan(30);
    expect(t).toBeLessThan(60);
    expect(st.a).toBeLessThan(a40);
  });

  it('stops from 90 km/h in B7 within the distance of 4.2 km/h/s plus the lag', () => {
    const st = moving(90);
    let t = 0;
    while (st.v > 0 && t < 60) {
      stepTrain(st, -7, SIM_DT);
      t += SIM_DT;
    }
    // v²/2d = 25² / (2 · 1.1667) = 268 m, plus ≈ 0.5 s at 25 m/s
    expect(st.s).toBeGreaterThan(265);
    expect(st.s).toBeLessThan(295);
    expect(st.v).toBe(0);
  });

  it('coasts in N with only a small loss of speed', () => {
    const v = run(moving(80), 0, 60).v * 3.6;
    expect(v).toBeGreaterThan(65);
    expect(v).toBeLessThan(80);
  });

  it('never rolls backwards and stays put when braking at standstill', () => {
    const st = run(createTrainState(100), EB_NOTCH, 5);
    expect(st.v).toBe(0);
    expect(st.s).toBe(100);
    run(st, 0, 5, 0.03);
    expect(st.v).toBe(0);
    expect(st.s).toBe(100);
  });

  it('does not exceed the design speed', () => {
    const v = run(moving(LINE_MAX_SPEED_MS * 3.6), MAX_POWER_NOTCH, 600).v * 3.6;
    expect(v).toBeLessThanOrEqual(120.1);
  });

  it('runs slower uphill than on the level', () => {
    const level = run(createTrainState(), MAX_POWER_NOTCH, 20).v;
    const uphill = run(createTrainState(), MAX_POWER_NOTCH, 20, 0.02).v;
    expect(uphill).toBeLessThan(level);
  });
});
