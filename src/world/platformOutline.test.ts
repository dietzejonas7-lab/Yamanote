import { describe, expect, it } from 'vitest';
import { TRAIN_LENGTH_M } from '../sim/e235.ts';
import { loadRoute } from './route.ts';
import { locate, PLATFORM_EDGE_OFFSET_M, platformOutline, runsAlongTrack } from './platformOutline.ts';
import { STOP_MARGIN_M, stopPositionS } from './stopPositions.ts';
import { createTrackPath } from './trackPath.ts';

const route = loadRoute();
const path = createTrackPath(route);

describe('platforms along our track', () => {
  it('keeps the station platforms and drops the Keiyō platforms crossing below', () => {
    const kept = route.platforms.filter((p) => runsAlongTrack(path, p)).map((p) => p.station);
    expect(kept).toEqual(['有楽町', '東京', '神田', '秋葉原', '御徒町']);
  });

  it('locates points left and right of the track', () => {
    const q = path.sample(2000);
    const left = locate(path, q.x + q.dz * 3, q.z - q.dx * 3, 1950, 2050);
    expect(left.s).toBeCloseTo(2000, 1);
    expect(left.offset).toBeCloseTo(3, 2);
    const right = locate(path, q.x - q.dz * 2, q.z + q.dx * 2, 1950, 2050);
    expect(right.offset).toBeCloseTo(-2, 2);
  });

  it('puts the platform edge at the edge offset along its whole length', () => {
    for (const p of route.platforms.filter((pl) => runsAlongTrack(path, pl))) {
      const offsets = platformOutline(path, p).map(([x, z]) => locate(path, x, z, p.s0 - 40, p.s1 + 40).offset);
      const near = Math.min(...offsets.map(Math.abs));
      expect(near).toBeCloseTo(PLATFORM_EDGE_OFFSET_M, 2);
      // the edge points follow the track densely
      const edge = offsets.filter((o) => Math.abs(Math.abs(o) - PLATFORM_EDGE_OFFSET_M) < 1e-3);
      expect(edge.length).toBeGreaterThan((p.s1 - p.s0) / 6);
    }
  });
});

describe('stop positions', () => {
  it('centres the train on the platform, front at least the margin before its end', () => {
    for (const st of route.stations) {
      const p = route.platforms.find((pl) => pl.osm === st.platform)!;
      const s = stopPositionS(st, route.platforms);
      expect(s).toBeLessThanOrEqual(p.s1 - STOP_MARGIN_M + 1e-9);
      expect(s).toBeLessThanOrEqual((p.s0 + p.s1) / 2 + TRAIN_LENGTH_M / 2 + 1e-9);
      expect(s).toBeGreaterThan(p.s0 + 100);
    }
  });

  it('falls back to the OSM stop position without a platform', () => {
    const st = { ...route.stations[0]!, platform: undefined };
    expect(stopPositionS(st, route.platforms)).toBe(st.stopS);
  });
});
