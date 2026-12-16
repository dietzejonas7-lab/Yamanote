import { describe, expect, it } from 'vitest';
import { trainDoorCentresFromFront } from '../sim/e235Doors.ts';
import { platformDoorLayout, platformEdges, trainFrontAt } from './platformEdges.ts';
import { loadRoute } from './route.ts';
import { stopPositionS } from './stopPositions.ts';

const route = loadRoute();
const edges = platformEdges(route);

describe('platform edges', () => {
  it('finds a track at both edges of every platform', () => {
    expect(edges.length).toBe(2 * route.platforms.length);
  });

  it('serves only the Yamanote edge of a side platform', () => {
    const jy02 = edges.filter((e) => e.platform.station === 'JY02');
    expect(jy02.filter((e) => e.served).every((e) => e.yamanote)).toBe(true);
    expect(jy02.filter((e) => e.served).length).toBe(2);
    expect(edges.filter((e) => e.platform.station === 'JY01' && e.served).length).toBe(4);
  });

  it('opens a platform door at each train door, inside the platform', () => {
    const n = trainDoorCentresFromFront().length;
    for (const e of edges) {
      if (!e.yamanote) {
        expect(e.doors).toEqual([]);
        continue;
      }
      expect(e.doors.length).toBe(n);
      expect(e.doors[0]!).toBeGreaterThan(e.platform.s0);
      expect(e.doors[n - 1]!).toBeLessThan(e.platform.s1);
    }
  });

  it('puts the train front of our track at our stop position', () => {
    for (const st of route.stations) {
      const p = route.platforms.find((pl) => pl.id === st.platform)!;
      expect(trainFrontAt(p, true)).toBeCloseTo(stopPositionS(st, route.platforms), 6);
    }
  });

  it('mirrors the doors for the outer loop running the other way', () => {
    const outer = edges.find((e) => e.yamanote && !e.forward)!;
    const front = trainFrontAt(outer.platform, false);
    expect(outer.doors[0]! - front).toBeCloseTo(trainDoorCentresFromFront()[0]!, 6);
  });
});

describe('platform door layout', () => {
  it('alternates housings and openings without overlap', () => {
    for (const e of edges.filter((x) => x.yamanote)) {
      const { housings, openings } = platformDoorLayout(e);
      expect(housings.length).toBe(openings.length + 1);
      for (let i = 0; i < openings.length; i++) {
        expect(housings[i]![1]).toBeCloseTo(openings[i]![0], 9);
        expect(openings[i]![1]).toBeCloseTo(housings[i + 1]![0], 9);
        expect(housings[i]![1] - housings[i]![0]).toBeGreaterThan(1);
      }
    }
  });
});
