import { describe, expect, it } from 'vitest';
import type { SideTrack } from './routeData.ts';
import { deckEdges } from './sideTracks.ts';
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
});

describe('deck edges', () => {
  it('narrows gradually where a track ends instead of in a step', () => {
    const side: SideTrack = { name: 's', line: 'parallel', forward: true, s0: 0, offsets: Array(101).fill(-20) };
    const { left, right } = deckEdges([side], 90, 140, 2, 0.5);
    expect(left.every((v) => v === 2)).toBe(true);
    expect(right[0]).toBe(-22); // s = 90, beside the track
    expect(right[20]).toBe(-17); // s = 110: 10 m past its end
    expect(right[50]).toBe(-2); // s = 140: back to our track
    for (let i = 1; i < right.length; i++) expect(right[i]! - right[i - 1]!).toBeLessThanOrEqual(0.5 + 1e-9);
  });
});
