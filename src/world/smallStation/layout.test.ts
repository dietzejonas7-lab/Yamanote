import { describe, expect, it } from 'vitest';
import type { PlatformData, SideTrack } from '../routeData.ts';
import { CANOPY_END_GAP_M, lateralAt, smallCanopy, smallPlatforms, spaced } from './layout.ts';

const track = (name: string, offset: number, forward = true): SideTrack => ({ name, line: 'main', forward, s0: 0, offsets: [offset, offset, offset] });
const platform = (id: string, left: number, right: number): PlatformData => ({ id, station: 'M01', tracks: id, s0: 0, s1: 2, left, right });

describe('small station layout', () => {
  it('finds the side of each platform its track runs along', () => {
    const tracks = [track('a', -50), track('b', -54, false)];
    const [p1, p2] = smallPlatforms([platform('1', -42.5, -48.5), platform('2', -55.5, -61.5)], tracks, 'main');
    expect(p1).toMatchObject({ side: -1, edge: -48.5, width: 6, forward: true });
    expect(p2).toMatchObject({ side: 1, edge: -55.5, width: 6, forward: false });
    // u runs from the track edge to the back
    expect(lateralAt(p1!, 6)).toBe(-42.5);
    expect(lateralAt(p2!, 6)).toBe(-61.5);
  });

  it('refuses a platform without a track of the line at an edge', () => {
    expect(() => smallPlatforms([platform('1', -40, -46)], [track('a', -50)], 'main')).toThrow(/no main track/);
  });

  it('spaces positions evenly and includes both ends', () => {
    expect(spaced(0, 10, 4.5)).toEqual([0, 5, 10]);
    expect(spaced(0, 1, 4)).toEqual([0, 1]);
  });

  it('leaves the platform ends uncovered and puts frames under the canopy', () => {
    const c = smallCanopy({ ...platform('1', 0, -6), s0: 100, s1: 330 });
    expect(c.s0).toBe(100 + CANOPY_END_GAP_M);
    expect(c.frames[0]).toBeGreaterThan(c.s0);
    expect(c.frames.at(-1)).toBeLessThan(c.s1);
  });
});
