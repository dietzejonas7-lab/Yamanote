import { describe, expect, it } from 'vitest';
import {
  atStop,
  createStopTracker,
  DOOR_CLOSE_S,
  DOOR_OPEN_DELAY_S,
  doorsLocked,
  DWELL_S,
  rateStop,
  STOP_TOLERANCE_M,
  updateStopTracker,
  type StopTracker,
} from './stopTracker.ts';

const stops = [1000, 2000, 3000];

function standFor(t: StopTracker, s: number, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 10); i++) updateStopTracker(t, s, 0, 0.1);
}

describe('stop tracker', () => {
  it('starts ready at a stop, approaching between stops, done after the last', () => {
    expect(createStopTracker(stops, 1000)).toMatchObject({ index: 0, phase: 'ready' });
    expect(createStopTracker(stops, 1500)).toMatchObject({ index: 1, phase: 'approach' });
    expect(createStopTracker(stops, 3500)).toMatchObject({ index: 3, phase: 'done' });
  });

  it('runs the doors after a stop within the tolerance and records the error', () => {
    const t = createStopTracker(stops, 1500);
    updateStopTracker(t, 2000 - STOP_TOLERANCE_M - 0.5, 0, 0.1);
    expect(t.phase).toBe('approach');
    updateStopTracker(t, 2000.23, 0, 0.1);
    expect(t).toMatchObject({ phase: 'arrived', result: { index: 1 } });
    expect(t.result!.error).toBeCloseTo(0.23, 9);
    expect(doorsLocked(t)).toBe(true);
    standFor(t, 2000.23, DOOR_OPEN_DELAY_S + 0.05);
    expect(t.phase).toBe('doorsOpen');
    standFor(t, 2000.23, DWELL_S);
    expect(t.phase).toBe('doorsClosing');
    standFor(t, 2000.23, DOOR_CLOSE_S);
    expect(t.phase).toBe('ready');
    expect(doorsLocked(t)).toBe(false);
    expect(atStop(t)).toBe(true);
    updateStopTracker(t, 2000.25, 0.3, 0.1);
    expect(t).toMatchObject({ index: 2, phase: 'approach' });
  });

  it('marks a stop as missed when the train passes beyond the tolerance', () => {
    const t = createStopTracker(stops, 1500);
    updateStopTracker(t, 2000 + STOP_TOLERANCE_M + 0.01, 0.5, 0.1);
    expect(t).toMatchObject({ index: 2, phase: 'approach', missed: 1 });
    updateStopTracker(t, 3000, 0, 0.1);
    expect(t).toMatchObject({ phase: 'arrived', missed: -1 });
  });

  it('is done after the last stop', () => {
    const t = createStopTracker(stops, 3000);
    updateStopTracker(t, 3000.5, 1, 0.1);
    expect(t.phase).toBe('done');
    updateStopTracker(t, 3100, 0, 0.1);
    expect(t.phase).toBe('done');
  });

  it('rates the stop accuracy', () => {
    expect(STOP_TOLERANCE_M).toBe(0.35);
    expect(rateStop(0.05)).toBe('Perfekt');
    expect(rateStop(-0.15)).toBe('Gut');
    expect(rateStop(0.3)).toBe('OK');
    expect(rateStop(0.5)).toBe('');
  });
});
