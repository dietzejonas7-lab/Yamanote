import { describe, expect, it } from 'vitest';
import type { SideTrack } from '../../src/world/routeData.ts';
import { minRelativeRadius, smoothTracks } from './sideTrackSmooth.ts';

/** As OSM draws it: leaves our track at s = 100 straight at 1:8, no curve. */
const branch: SideTrack = { name: 'b', osmIds: [1], s0: 100, offsets: Array.from({ length: 161 }, (_, i) => Math.min(i / 8, 20)) };

describe('side track smoothing', () => {
  it('lets a switch depart tangentially, starting a little before the OSM node', () => {
    const [t] = smoothTracks([branch], 1.5);
    expect(t!.s0).toBeLessThan(100);
    expect(t!.offsets[0]!).toBeLessThan(0.05);
    expect(t!.offsets[1]! - t!.offsets[0]!).toBeLessThan(0.02); // tangential, not at 1:8
    expect(minRelativeRadius(t!)).toBeGreaterThan(120);
  });

  it('keeps straight parallel tracks and free ends where they are', () => {
    const parallel: SideTrack = { name: 'p', osmIds: [2], s0: 0, offsets: Array.from({ length: 100 }, (_, i) => 4 + i * 0.01) };
    const [t] = smoothTracks([parallel], 1.5);
    expect(t!.s0).toBe(0);
    expect(t!.offsets).toHaveLength(100);
    t!.offsets.forEach((o, i) => expect(o).toBeCloseTo(parallel.offsets[i]!, 1));
  });
});
