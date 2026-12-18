import { describe, expect, it } from 'vitest';
import type { SideTrack } from './routeData.ts';
import { SHARED_SLEEPER_GAP_M, sleeperLayout, sleeperStations } from './sleepers.ts';
import { SLEEPER_LENGTH_M, SLEEPER_SPACING_M } from './trackConstants.ts';

/** A track branching off ours to the left: 0 m at s = 0, 4 m at s = 40. */
const branch: SideTrack = { name: 'b', line: 'parallel', forward: true, s0: 0, offsets: Array.from({ length: 41 }, (_, i) => i / 10) };

describe('sleepers', () => {
  it('lies on one global grid', () => {
    expect(sleeperStations(0, 3)).toEqual([0.3, 0.9, 1.5, 2.1, 2.7].map((v) => expect.closeTo(v, 9)));
    expect(sleeperStations(250, 251)[0]! % SLEEPER_SPACING_M).toBeCloseTo(SLEEPER_SPACING_M / 2, 9);
  });

  it('gives a switch long shared sleepers, square to the through track, and splits them once apart', () => {
    const near = sleeperLayout([branch], 10, 10.6);
    expect(near).toHaveLength(1);
    expect(near[0]!.length).toBeCloseTo(1.05 + SLEEPER_LENGTH_M, 2);
    expect(near[0]!.slope).toBe(0);
    const s = 10 * (SHARED_SLEEPER_GAP_M + 0.5);
    const far = sleeperLayout([branch], s, s + 0.6);
    expect(far).toHaveLength(2);
    expect(far.every((p) => p.length === SLEEPER_LENGTH_M)).toBe(true);
    expect(far[1]!.slope).toBeCloseTo(0.1, 6);
  });
  it('lays sleepers in between on a lone track that swings out steeply', () => {
    // 100 m of a track 50 m away whose offset changes by 1.5 m per metre of our s.
    const steep: SideTrack = { name: 's', line: 'main', forward: true, s0: 0, offsets: Array.from({ length: 101 }, (_, i) => -50 - 1.5 * i) };
    const flat: SideTrack = { ...steep, offsets: steep.offsets.map(() => -50) };
    const count = (t: SideTrack) => sleeperLayout([t], 10, 90).filter((p) => p.offset < -10).length;
    expect(count(steep)).toBe(2 * count(flat));
  });
});
