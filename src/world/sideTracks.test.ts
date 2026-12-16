import { describe, expect, it } from 'vitest';
import { loadRoute } from './route.ts';
import { offsetAt, sideTrackPath, trackOffsetsAt } from './sideTracks.ts';
import { createTrackPath } from './trackPath.ts';
import type { SideTrack } from './routeData.ts';

const route = loadRoute();
const path = createTrackPath(route);
const FIRST_STOP_S = route.stations[0]!.stopS;

describe('side tracks', () => {
  it('interpolates the offset and is undefined outside the track', () => {
    const t: SideTrack = { name: 't', line: 'parallel', forward: true, s0: 10, offsets: [4, 5, 7] };
    expect(offsetAt(t, 10)).toBe(4);
    expect(offsetAt(t, 11.5)).toBeCloseTo(6, 9);
    expect(offsetAt(t, 12)).toBe(7);
    expect(offsetAt(t, 9.9)).toBeUndefined();
    expect(offsetAt(t, 12.1)).toBeUndefined();
  });

  it('puts a side track path beside ours at its offset, heading along', () => {
    const t: SideTrack = { name: 't', line: 'parallel', forward: true, s0: 1990, offsets: Array(21).fill(4.5) };
    const q = path.sample(2000);
    const p = sideTrackPath(path, t).sample(2000);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeCloseTo(4.5, 2);
    expect(p.dx * q.dx + p.dz * q.dz).toBeGreaterThan(0.999);
  });

  it('has six tracks at the first station, ours second from the left, the through tracks at least 4 m apart', () => {
    const offsets = trackOffsetsAt(route.sideTracks, FIRST_STOP_S).sort((a, b) => b - a);
    // Two loops, the parallel line around the islands, the main line passing outside.
    expect(offsets).toHaveLength(6);
    expect(route.sideTracks.filter((t) => t.line === 'main' && t.s0 === 0)).toHaveLength(2);
    expect(offsets.indexOf(0)).toBe(1);
    // Partial tracks (switches, sidings) come closer in their switches; the generator checks them.
    const full = route.sideTracks.filter((t) => t.s0 === 0 && t.offsets.length > route.length);
    for (let s = 0; s <= route.length; s += 10) {
      const o = trackOffsetsAt(full, s).sort((a, b) => b - a);
      expect(o.slice(1).every((v, i) => o[i]! - v >= 4 - 1e-3)).toBe(true);
    }
  });
});
