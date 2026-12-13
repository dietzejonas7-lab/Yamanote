/**
 * Which stop the train is heading for, and whether it has stopped there.
 * Plain numbers only; stop positions are positions of the train front.
 */

// GAMEPLAY: a stop counts as made when the train stands within this distance
// of the stop position. Step 7 sets the real tolerance and the scoring.
export const STOP_WINDOW_M = 5;

export interface StopTracker {
  /** Stop positions of the train front, increasing. */
  readonly stops: readonly number[];
  /** Index of the stop ahead (or the one the train stands at); stops.length = none left. */
  index: number;
  /** True while the train stands at stops[index]. */
  served: boolean;
  /** Index of the last stop passed without stopping, −1 if none since the last stop made. */
  missed: number;
}

/** Starts at `s`; a train created at a stop position stands at that stop. */
export function createStopTracker(stops: readonly number[], s: number): StopTracker {
  let index = stops.findIndex((stop) => stop >= s - STOP_WINDOW_M);
  if (index < 0) index = stops.length;
  const served = index < stops.length && Math.abs(stops[index]! - s) <= STOP_WINDOW_M;
  return { stops, index, served, missed: -1 };
}

/** Call after every simulation step with the new position and speed. */
export function updateStopTracker(t: StopTracker, s: number, v: number): void {
  if (t.index >= t.stops.length) return;
  const stop = t.stops[t.index]!;
  if (t.served) {
    if (v > 0) {
      t.index++;
      t.served = false;
    }
    return;
  }
  if (v === 0 && Math.abs(s - stop) <= STOP_WINDOW_M) {
    t.served = true;
    t.missed = -1;
  } else if (s > stop + STOP_WINDOW_M) {
    t.missed = t.index;
    t.index++;
  }
}

/** Stop position ahead, or undefined after the last stop. */
export function nextStopS(t: StopTracker): number | undefined {
  return t.stops[t.index];
}
