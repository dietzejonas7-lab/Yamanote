import { describe, expect, it } from 'vitest';
import { createDriveSession, restartDrive, setAutopilot, setLever, START_NOTCH, stepDrive } from './drive.ts';
import { SIM_DT } from './fixedStep.ts';
import { DOOR_CLOSE_S, DOOR_OPEN_DELAY_S, DWELL_S } from './stopTracker.ts';

// Stop positions of Tokyo, Kanda, Akihabara (src/world/stopPositions.ts).
const stops = [1622.1, 2813.4, 3610.2];
const STOP_SECONDS = DOOR_OPEN_DELAY_S + DWELL_S + DOOR_CLOSE_S;

function run(d: ReturnType<typeof createDriveSession>, seconds: number) {
  for (let t = 0; t < seconds; t += SIM_DT) stepDrive(d, SIM_DT);
}

describe('drive session', () => {
  it('starts standing at the first stop, brake applied, doors closed', () => {
    const d = createDriveSession(stops);
    expect(d.lever).toBe(START_NOTCH);
    run(d, 5);
    expect(d.train.s).toBe(stops[0]);
    expect(d.tracker).toMatchObject({ index: 0, phase: 'ready' });
  });

  it('follows the lever and moves on to the next stop after departure', () => {
    const d = createDriveSession(stops);
    setLever(d, 5);
    run(d, 10);
    expect(d.train.v * 3.6).toBeGreaterThan(25);
    expect(d.tracker).toMatchObject({ index: 1, phase: 'approach' });
    setLever(d, -7);
    run(d, 15);
    expect(d.train.v).toBe(0);
  });

  it('cuts traction while the doors are open', () => {
    const d = createDriveSession(stops, stops[1]! - 100);
    setAutopilot(d, true);
    for (let t = 0; t < 60 && d.tracker.phase !== 'doorsOpen'; t += SIM_DT) stepDrive(d, SIM_DT);
    expect(d.tracker.phase).toBe('doorsOpen');
    setLever(d, 5);
    run(d, 3);
    expect(d.train.v).toBe(0);
    run(d, DWELL_S + DOOR_CLOSE_S);
    expect(d.tracker.phase).not.toBe('doorsOpen');
    expect(d.train.v).toBeGreaterThan(0);
  });

  it('autopilot makes every stop and holds after the last one', () => {
    const d = createDriveSession(stops);
    setAutopilot(d, true);
    run(d, 300);
    expect(d.tracker.result?.index).toBe(2);
    expect(Math.abs(d.tracker.result!.error)).toBeLessThan(0.1);
    expect(d.tracker.missed).toBe(-1);
    expect(d.train.v).toBe(0);
    expect(d.lever).toBeLessThan(0);
  });

  it('autopilot waits for the doors before departing', () => {
    const d = createDriveSession(stops, stops[1]! - 100);
    setAutopilot(d, true);
    let arrivedAt = -1;
    let departedAt = -1;
    for (let t = 0; t < 120 && departedAt < 0; t += SIM_DT) {
      stepDrive(d, SIM_DT);
      if (arrivedAt < 0 && d.tracker.phase === 'arrived') arrivedAt = t;
      if (arrivedAt >= 0 && d.train.v > 0) departedAt = t;
    }
    expect(departedAt - arrivedAt).toBeGreaterThan(STOP_SECONDS - 0.1);
    expect(departedAt - arrivedAt).toBeLessThan(STOP_SECONDS + 1);
  });

  it('moving the lever takes over from the autopilot', () => {
    const d = createDriveSession(stops);
    setAutopilot(d, true);
    run(d, 5);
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
    expect(d.tracker).toMatchObject({ index: 0, phase: 'ready' });
    expect(d.autopilot).toBeNull();
    expect(d.lever).toBe(START_NOTCH);
  });
});
