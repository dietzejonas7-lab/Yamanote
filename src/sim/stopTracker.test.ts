import { describe, expect, it } from 'vitest';
import { createStopTracker, nextStopS, STOP_WINDOW_M, updateStopTracker } from './stopTracker.ts';

const stops = [1000, 2000, 3000];

describe('stop tracker', () => {
  it('starts standing at a stop or heading for the next one', () => {
    expect(createStopTracker(stops, 1000)).toMatchObject({ index: 0, served: true });
    expect(createStopTracker(stops, 1500)).toMatchObject({ index: 1, served: false });
    expect(createStopTracker(stops, 3500)).toMatchObject({ index: 3, served: false });
    expect(nextStopS(createStopTracker(stops, 3500))).toBeUndefined();
  });

  it('moves on to the next stop when the train departs', () => {
    const t = createStopTracker(stops, 1000);
    updateStopTracker(t, 1000, 0);
    expect(t).toMatchObject({ index: 0, served: true });
    updateStopTracker(t, 1000.01, 0.5);
    expect(t).toMatchObject({ index: 1, served: false });
  });

  it('counts a stop when the train stands within the window', () => {
    const t = createStopTracker(stops, 1500);
    updateStopTracker(t, 2000 - STOP_WINDOW_M - 1, 0);
    expect(t.served).toBe(false);
    updateStopTracker(t, 2000 - 0.3, 0);
    expect(t).toMatchObject({ index: 1, served: true, missed: -1 });
  });

  it('marks a stop as missed when the train runs past the window', () => {
    const t = createStopTracker(stops, 1500);
    updateStopTracker(t, 2000 + STOP_WINDOW_M + 0.1, 10);
    expect(t).toMatchObject({ index: 2, served: false, missed: 1 });
    updateStopTracker(t, 3000, 0);
    expect(t).toMatchObject({ index: 2, served: true, missed: -1 });
    updateStopTracker(t, 3001, 1);
    expect(t.index).toBe(3);
    updateStopTracker(t, 4000, 0);
    expect(t.index).toBe(3);
  });
});
