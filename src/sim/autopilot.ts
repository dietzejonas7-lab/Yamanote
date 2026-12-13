/**
 * Autopilot from stop to stop: holds the brake while the doors are open,
 * then drives to the next stop with an AutoDriver. Plain numbers only.
 */
import { AUTO_HOLD_NOTCH, autoDrive, createAutoDriver, type AutoDriver } from './autoDriver.ts';
import { doorsLocked, type StopTracker } from './stopTracker.ts';
import type { Notch, TrainState } from './train.ts';

export interface Autopilot {
  driver: AutoDriver | null;
}

export function createAutopilot(): Autopilot {
  return { driver: null };
}

/** Notch for this step; holds the brake at stops and after the last stop. */
export function autopilotNotch(ap: Autopilot, train: TrainState, stops: StopTracker): Notch {
  if (doorsLocked(stops) || stops.phase === 'done') return AUTO_HOLD_NOTCH;
  // Ready at a stop: depart for the next one (the tracker moves on once the train rolls).
  const target = stops.phase === 'ready' ? stops.index + 1 : stops.index;
  const targetS = stops.stops[target];
  if (targetS === undefined) return AUTO_HOLD_NOTCH;
  if (ap.driver?.targetS !== targetS) ap.driver = createAutoDriver(targetS);
  return autoDrive(ap.driver, train);
}
