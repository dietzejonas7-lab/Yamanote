import { describe, expect, it } from 'vitest';
import { loadRoute } from './route.ts';
import { locate, PLATFORM_EDGE_OFFSET_M, platformOutline, runsAlongTrack } from './platformOutline.ts';
import { offsetAt, sideTrackPath, trackOffsetsAt } from './sideTracks.ts';
import { createTrackPath } from './trackPath.ts';
import type { SideTrack } from './routeData.ts';

const route = loadRoute();
const path = createTrackPath(route);
const KANDA_S = route.stations.find((s) => s.id === 'JY02')!.stopS;

describe('side tracks', () => {
  it('interpolates the offset and is undefined outside the track', () => {
    const t: SideTrack = { name: 't', osmIds: [1], s0: 10, offsets: [4, 5, 7] };
    expect(offsetAt(t, 10)).toBe(4);
    expect(offsetAt(t, 11.5)).toBeCloseTo(6, 9);
    expect(offsetAt(t, 12)).toBe(7);
    expect(offsetAt(t, 9.9)).toBeUndefined();
    expect(offsetAt(t, 12.1)).toBeUndefined();
  });

  it('puts a side track path beside ours at its offset, heading along', () => {
    const t: SideTrack = { name: 't', osmIds: [1], s0: 1990, offsets: Array(21).fill(4.5) };
    const q = path.sample(2000);
    const p = sideTrackPath(path, t).sample(2000);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeCloseTo(4.5, 2);
    expect(p.dx * q.dx + p.dz * q.dz).toBeGreaterThan(0.999);
  });

  it('has the six tracks of Kanda in the OSM order (left to right in travel direction)', () => {
    const offsets = trackOffsetsAt(route.sideTracks, KANDA_S).sort((a, b) => b - a);
    // Chūō, Chūō, Keihin-Tōhoku north, ours, Yamanote outer, Keihin-Tōhoku south
    expect(offsets).toHaveLength(6);
    expect(offsets.indexOf(0)).toBe(3);
    const gaps = offsets.slice(1).map((o, i) => offsets[i]! - o);
    expect(gaps.every((g) => g > 3.5)).toBe(true);
  });

  it('keeps all three island platforms of Kanda, each edge at the clearance from its track', () => {
    const kanda = route.platforms.filter((p) => p.station === '神田' && runsAlongTrack(path, p, route.sideTracks));
    expect(kanda.map((p) => p.ref).sort()).toEqual(['1;2', '3;4', '5;6']);
    for (const p of kanda) {
      const mid = (p.s0 + p.s1) / 2;
      const pts = platformOutline(path, p, route.sideTracks).map(([x, z]) => locate(path, x, z, p.s0 - 40, p.s1 + 40));
      const near = pts.filter((q) => Math.abs(q.s - mid) < 20).sort((a, b) => a.offset - b.offset);
      for (const q of [near[0]!, near[near.length - 1]!]) {
        const d = Math.min(...trackOffsetsAt(route.sideTracks, q.s).map((o) => Math.abs(q.offset - o)));
        expect(d).toBeCloseTo(PLATFORM_EDGE_OFFSET_M, 1);
      }
    }
  });
});
