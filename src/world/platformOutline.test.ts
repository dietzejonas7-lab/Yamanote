import { describe, expect, it } from 'vitest';
import { TRAIN_LENGTH_M } from '../sim/e235.ts';
import { loadRoute } from './route.ts';
import { isLeftOfUs, platformOutline } from './platformOutline.ts';
import { trackOffsetsAt } from './sideTracks.ts';
import { STOP_MARGIN_M, stopPositionS } from './stopPositions.ts';
import { PLATFORM_EDGE_OFFSET_M } from './trackConstants.ts';
import { createTrackPath } from './trackPath.ts';

const route = loadRoute();
const path = createTrackPath(route);

describe('platforms', () => {
  it('runs each outline along both edges at the platform offsets', () => {
    for (const p of route.platforms) {
      const pts = platformOutline(path, p);
      expect(pts.length).toBeGreaterThan(2 * ((p.s1 - p.s0) / 5));
      const q = path.sample(p.s0);
      const [x, z] = pts[0]!;
      expect((x - q.x) * q.dz - (z - q.z) * q.dx).toBeCloseTo(p.left, 6);
    }
  });

  it('has its edges at the clearance from the tracks beside it, and no track through it', () => {
    for (const p of route.platforms) {
      for (let s = p.s0; s <= p.s1; s += 10) {
        for (const o of trackOffsetsAt(route.sideTracks, s)) {
          const inside = o > p.right - PLATFORM_EDGE_OFFSET_M + 1e-3 && o < p.left + PLATFORM_EDGE_OFFSET_M - 1e-3;
          expect(inside).toBe(false);
        }
      }
    }
  });

  it('puts our own platform at our track, on the left (shared with the parallel line)', () => {
    expect(route.stations.map((st) => isLeftOfUs(route.platforms.find((p) => p.id === st.platform)!))).toEqual([true, true, true]);
  });
});

describe('stop positions', () => {
  it('centres the train on the platform, front at least the margin before its end', () => {
    for (const st of route.stations) {
      const p = route.platforms.find((pl) => pl.id === st.platform)!;
      const s = stopPositionS(st, route.platforms);
      expect(s).toBeLessThanOrEqual(p.s1 - STOP_MARGIN_M + 1e-9);
      expect(s - TRAIN_LENGTH_M).toBeGreaterThanOrEqual(p.s0);
      expect(st.stopS).toBeCloseTo(s, 3);
    }
  });

  it('falls back to the station stop position without a platform', () => {
    const st = { ...route.stations[0]!, platform: 'none' };
    expect(stopPositionS(st, route.platforms)).toBe(st.stopS);
  });
});
