import { describe, expect, it } from 'vitest';
import { DOOR_CLOSING_S, DOOR_OPENING_S, doorOpenness } from './doorMotion.ts';
import { DOOR_CLOSE_S, DWELL_S, type StopTracker } from './stopTracker.ts';

const at = (phase: StopTracker['phase'], timer: number): StopTracker => ({ stops: [0], index: 0, phase, timer, missed: -1, result: null });

describe('door motion', () => {
  it('stays closed until the doors open, then opens over the opening time', () => {
    expect(doorOpenness(at('arrived', 1))).toBe(0);
    expect(doorOpenness(at('doorsOpen', DWELL_S))).toBe(0);
    expect(doorOpenness(at('doorsOpen', DWELL_S - DOOR_OPENING_S / 2))).toBeCloseTo(0.5, 9);
    expect(doorOpenness(at('doorsOpen', DWELL_S - DOOR_OPENING_S))).toBe(1);
    expect(doorOpenness(at('doorsOpen', 0.1))).toBe(1);
  });

  it('holds open through the chime, then closes before the train may leave', () => {
    expect(doorOpenness(at('doorsClosing', DOOR_CLOSE_S))).toBe(1);
    expect(doorOpenness(at('doorsClosing', DOOR_CLOSING_S))).toBe(1);
    expect(doorOpenness(at('doorsClosing', DOOR_CLOSING_S / 2))).toBeCloseTo(0.5, 9);
    expect(doorOpenness(at('doorsClosing', 0))).toBe(0);
    expect(doorOpenness(at('ready', 0))).toBe(0);
  });
});
