import { describe, expect, it } from 'vitest';
import { createDoorCueCursor, pollDoorCues, type DoorCue } from './doorCues.ts';
import { DOOR_CLOSING_S } from './doorMotion.ts';
import { DOOR_CLOSE_S, DOOR_OPEN_DELAY_S, DWELL_S, createStopTracker, updateStopTracker } from './stopTracker.ts';

describe('door cues', () => {
  it('chimes and moves the doors once each through a stop', () => {
    const t = createStopTracker([100], 50);
    const cursor = createDoorCueCursor(t);
    const heard: [number, DoorCue][] = [];
    const dt = 1 / 60;
    let time = 0;
    // Stand at the stop for the whole door cycle, then leave.
    for (let i = 0; i < 60 * 30; i++) {
      updateStopTracker(t, 100, 0, dt);
      time += dt;
      for (const c of pollDoorCues(cursor, t)) heard.push([time, c]);
    }
    expect(t.phase).toBe('ready');
    expect(heard.map(([, c]) => c)).toEqual(['chime', 'open', 'chime', 'close', 'shut']);
    const open = DOOR_OPEN_DELAY_S;
    const closing = open + DWELL_S;
    const expected = [open, open, closing, closing + DOOR_CLOSE_S - DOOR_CLOSING_S, closing + DOOR_CLOSE_S];
    // Each phase change may lag by a frame.
    heard.forEach(([s], i) => expect(Math.abs(s - expected[i]!)).toBeLessThan(0.1));
  });

  it('stays quiet while running and when starting at a stop', () => {
    const t = createStopTracker([100], 100);
    const cursor = createDoorCueCursor(t);
    expect(t.phase).toBe('ready');
    updateStopTracker(t, 100, 0, 0.1);
    expect(pollDoorCues(cursor, t)).toEqual([]);
    updateStopTracker(t, 100.5, 5, 0.1);
    expect(pollDoorCues(cursor, t)).toEqual([]);
  });
});
