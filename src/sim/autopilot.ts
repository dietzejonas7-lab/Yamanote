/**
 * Autopilot from stop to stop: waits at each stop, then drives to the next
 * one with an AutoDriver. Plain numbers only.
 */
import { AUTO_HOLD_NOTCH, autoDrive, createAutoDriver, type AutoDriver } from './autoDriver.ts';
import type { StopTracker } from './stopTracker.ts';
import type { Notch, TrainState } from './train.ts';

// GAMEPLAY: autopilot dwell time at a stop, not a timetable.
export const AUTO_DWELL_S = 15;

export interface Autopilot {
  driver: AutoDriver | null;
  /** Remaining dwell time while standing at a stop. */
  dwell: number;
}

export function createAutopilot(): Autopilot {
  return { driver: null, dwell: AUTO_DWELL_S };
}

/** Notch for this step; holds the brake after the last stop. */
export function autopilotNotch(ap: Autopilot, train: TrainState, stops: StopTracker, dt: number): Notch {
  let target = stops.index;
  if (stops.served) {
    ap.dwell -= dt;
    if (ap.dwell > 0) return AUTO_HOLD_NOTCH;
    // Depart: the tracker moves on to the next stop as soon as the train rolls.
    target++;
  } else {
    ap.dwell = AUTO_DWELL_S;
  }
  const targetS = stops.stops[target];
  if (targetS === undefined) return AUTO_HOLD_NOTCH;
  if (ap.driver?.targetS !== targetS) ap.driver = createAutoDriver(targetS);
  return autoDrive(ap.driver, train);
}
