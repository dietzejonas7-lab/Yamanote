/**
 * One drive along the stops: train, stop tracking, and who controls the
 * train (the player's lever or the autopilot). Plain numbers only.
 */
import { BRAKE_NOTCHES } from './e235.ts';
import { autopilotNotch, createAutopilot, type Autopilot } from './autopilot.ts';
import { createStopTracker, doorsLocked, updateStopTracker, type StopTracker } from './stopTracker.ts';
import { clampNotch, createTrainState, stepTrain, type Notch, type TrainState } from './train.ts';

/** The train is secured with the full service brake when a drive starts. */
export const START_NOTCH: Notch = -BRAKE_NOTCHES;

export interface DriveSession {
  readonly stops: readonly number[];
  readonly train: TrainState;
  tracker: StopTracker;
  /** null while the player drives. */
  autopilot: Autopilot | null;
  /** Lever position (set by the player, follows the autopilot while it drives). */
  lever: Notch;
}

export function createDriveSession(stops: readonly number[], startS = stops[0] ?? 0): DriveSession {
  return {
    stops,
    train: createTrainState(startS),
    tracker: createStopTracker(stops, startS),
    autopilot: null,
    lever: START_NOTCH,
  };
}

/** Puts the train back standing at `startS` (default: the first stop), player driving. */
export function restartDrive(d: DriveSession, startS = d.stops[0] ?? 0): void {
  Object.assign(d.train, createTrainState(startS));
  d.tracker = createStopTracker(d.stops, startS);
  d.autopilot = null;
  d.lever = START_NOTCH;
}

/** The player moves the lever; this takes over from the autopilot. */
export function setLever(d: DriveSession, notch: Notch): void {
  d.autopilot = null;
  d.lever = clampNotch(notch);
}

export function setAutopilot(d: DriveSession, on: boolean): void {
  if (on && d.autopilot === null) d.autopilot = createAutopilot();
  if (!on) d.autopilot = null;
}

/** Notch acting on the train: no traction while the doors are not closed (door interlock). */
export function effectiveNotch(d: DriveSession): Notch {
  return doorsLocked(d.tracker) && d.lever > 0 ? 0 : d.lever;
}

export function stepDrive(d: DriveSession, dt: number): void {
  if (d.autopilot) d.lever = autopilotNotch(d.autopilot, d.train, d.tracker);
  stepTrain(d.train, effectiveNotch(d), dt);
  updateStopTracker(d.tracker, d.train.s, d.train.v, dt);
}
