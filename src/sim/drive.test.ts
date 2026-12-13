import { describe, expect, it } from 'vitest';
import { AUTO_DWELL_S } from './autopilot.ts';
import { createDriveSession, restartDrive, setAutopilot, setLever, START_NOTCH, stepDrive } from './drive.ts';
import { SIM_DT } from './fixedStep.ts';

// OSM stop positions of Tokyo, Kanda, Akihabara.
const stops = [1505.5, 2739.8, 3497.5];

function run(d: ReturnType<typeof createDriveSession>, seconds: number) {
  for (let t = 0; t < seconds; t += SIM_DT) stepDrive(d, SIM_DT);
}

describe('drive session', () => {
  it('starts standing at the first stop with the brake applied', () => {
    const d = createDriveSession(stops);
    expect(d.lever).toBe(START_NOTCH);
    run(d, 5);
    expect(d.train.s).toBe(stops[0]);
    expect(d.tracker).toMatchObject({ index: 0, served: true });
  });

  it('follows the lever and moves on to the next stop after departure', () => {
    const d = createDriveSession(stops);
    setLever(d, 5);
    run(d, 10);
    expect(d.train.v * 3.6).toBeGreaterThan(25);
    expect(d.tracker).toMatchObject({ index: 1, served: false });
    setLever(d, -7);
    run(d, 15);
    expect(d.train.v).toBe(0);
  });

  it('autopilot serves every stop and holds after the last one', () => {
    const d = createDriveSession(stops);
    setAutopilot(d, true);
    const made: number[] = [];
    let served = true;
    for (let t = 0; t < 400; t += SIM_DT) {
      stepDrive(d, SIM_DT);
      if (d.tracker.served && !served) made.push(d.train.s - stops[d.tracker.index]!);
      served = d.tracker.served;
    }
    expect(made).toHaveLength(2);
    for (const err of made) expect(Math.abs(err)).toBeLessThan(0.1);
    expect(d.tracker.index).toBe(2);
    expect(d.train.v).toBe(0);
    expect(d.lever).toBeLessThan(0);
  });

  it('autopilot waits at a stop before departing', () => {
    const d = createDriveSession(stops);
    setAutopilot(d, true);
    run(d, AUTO_DWELL_S - 1);
    expect(d.train.s).toBe(stops[0]);
    run(d, 3);
    expect(d.train.v).toBeGreaterThan(0);
  });

  it('moving the lever takes over from the autopilot', () => {
    const d = createDriveSession(stops);
    setAutopilot(d, true);
    run(d, AUTO_DWELL_S + 5);
    expect(d.lever).toBe(5);
    setLever(d, 0);
    expect(d.autopilot).toBeNull();
    run(d, 1);
    expect(d.lever).toBe(0);
  });

  it('restarts standing at the first stop', () => {
    const d = createDriveSession(stops, 3000);
    setAutopilot(d, true);
    run(d, 30);
    restartDrive(d);
    expect(d.train).toMatchObject({ s: stops[0], v: 0 });
    expect(d.tracker).toMatchObject({ index: 0, served: true });
    expect(d.autopilot).toBeNull();
    expect(d.lever).toBe(START_NOTCH);
  });
});
