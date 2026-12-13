/**
 * DEMO run until the player drives (Phase 1 step 6): the autopilot drives
 * from stop to stop, waits, and starts over at the first stop after the last.
 */
import { autoDrive, createAutoDriver, DEMO_HOLD_NOTCH, type AutoDriver } from './autoDriver.ts';
import { createTrainState, stepTrain, type Notch, type TrainState } from './train.ts';

// GAMEPLAY: demo dwell times, not a timetable.
export const DEMO_FIRST_DWELL_S = 5;
export const DEMO_DWELL_S = 20;

export interface DemoRun {
  /** Stop positions of the train front, increasing. */
  readonly stops: readonly number[];
  readonly train: TrainState;
  /** Index of the stop the train is heading for or standing at. */
  stopIndex: number;
  /** Remaining dwell time; the train is driving while it is ≤ 0. */
  dwell: number;
  driver: AutoDriver | null;
  notch: Notch;
}

/**
 * Starts standing at the first stop, or at `startS` heading for the next stop
 * ahead of it.
 */
export function createDemoRun(stops: readonly number[], startS = stops[0]!): DemoRun {
  if (stops.length === 0) throw new Error('demo run needs at least one stop');
  let stopIndex = stops.findIndex((s) => s >= startS - 0.5);
  // Behind the last stop: wait there, then start over at the first stop.
  const pastLast = stopIndex < 0;
  if (pastLast) stopIndex = stops.length - 1;
  const atStop = pastLast || Math.abs(stops[stopIndex]! - startS) <= 0.5;
  return {
    stops,
    train: createTrainState(startS),
    stopIndex,
    dwell: atStop ? DEMO_FIRST_DWELL_S : 0,
    driver: atStop ? null : createAutoDriver(stops[stopIndex]!),
    notch: DEMO_HOLD_NOTCH,
  };
}

function restart(run: DemoRun): void {
  Object.assign(run.train, createTrainState(run.stops[0]!));
  run.stopIndex = 0;
  run.dwell = DEMO_FIRST_DWELL_S;
  run.driver = null;
}

export function stepDemoRun(run: DemoRun, dt: number): void {
  if (run.driver === null) {
    run.dwell -= dt;
    if (run.dwell <= 0) {
      if (run.stopIndex + 1 < run.stops.length) {
        run.stopIndex++;
        run.driver = createAutoDriver(run.stops[run.stopIndex]!);
      } else {
        restart(run);
      }
    }
  }
  run.notch = run.driver ? autoDrive(run.driver, run.train) : DEMO_HOLD_NOTCH;
  stepTrain(run.train, run.notch, dt);
  if (run.driver?.phase === 'stopped') {
    run.driver = null;
    run.dwell = DEMO_DWELL_S;
  }
}
