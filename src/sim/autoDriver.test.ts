import { describe, expect, it } from 'vitest';
import { autoDrive, createAutoDriver, DEMO_CRUISE_MS, requiredDecel } from './autoDriver.ts';
import { DEMO_DWELL_S, DEMO_FIRST_DWELL_S, createDemoRun, stepDemoRun } from './demoRun.ts';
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
  // Distances between the OSM stop positions: Tokyo–Kanda, Kanda–Akihabara.
  for (const dist of [1234.3, 757.8, 300, 120]) {
    it(`stops within 10 cm after ${dist} m`, () => {
      const { st, d, changes, vmax } = driveTo(dist);
      expect(d.phase).toBe('stopped');
      expect(Math.abs(st.s - dist)).toBeLessThan(0.1);
      expect(vmax).toBeLessThan(DEMO_CRUISE_MS + 1 / 3.6);
      expect(changes).toBeLessThan(20);
    });
  }
});

describe('demo run', () => {
  const stops = [1505.5, 2739.8, 3497.5];

  it('waits, drives to every stop, and starts over', () => {
    const run = createDemoRun(stops);
    expect(run.train.s).toBe(stops[0]);
    const reached: number[] = [];
    let wasDriving = false;
    for (let t = 0; t < 600 && reached.length < 3; t += SIM_DT) {
      stepDemoRun(run, SIM_DT);
      const driving = run.driver !== null;
      if (wasDriving && !driving) reached.push(run.train.s);
      if (!wasDriving && driving && reached.length === 2) reached.push(run.train.s);
      wasDriving = driving;
    }
    expect(Math.abs(reached[0]! - stops[1]!)).toBeLessThan(0.1);
    expect(Math.abs(reached[1]! - stops[2]!)).toBeLessThan(0.1);
    // After the last stop the run starts over standing at the first stop.
    expect(reached[2]).toBe(stops[0]);
  });

  it('holds the brake while dwelling', () => {
    const run = createDemoRun(stops);
    for (let t = 0; t < DEMO_FIRST_DWELL_S - 1; t += SIM_DT) stepDemoRun(run, SIM_DT);
    expect(run.train.s).toBe(stops[0]);
    expect(run.notch).toBeLessThan(0);
    expect(DEMO_DWELL_S).toBeGreaterThan(DEMO_FIRST_DWELL_S);
  });

  it('starting between stops heads for the next stop', () => {
    const run = createDemoRun(stops, 2000);
    expect(run.stopIndex).toBe(1);
    expect(run.driver).not.toBeNull();
  });

  it('starting behind the last stop waits and starts over', () => {
    const run = createDemoRun(stops, 4000);
    expect(run.driver).toBeNull();
    for (let t = 0; t < DEMO_FIRST_DWELL_S + 1; t += SIM_DT) stepDemoRun(run, SIM_DT);
    expect(run.train.s).toBe(stops[0]);
  });
});
