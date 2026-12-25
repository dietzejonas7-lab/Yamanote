import { describe, expect, it } from 'vitest';
import { loadRoute } from '../route.ts';
import { createTrackPath } from '../trackPath.ts';
import { writeBuilding } from './buildingMesh.ts';
import { chunkContent, createCityLayout } from './cityLayout.ts';
import type { Lot } from './cityLots.ts';
import { MeshWriter } from './meshWriter.ts';
import { otherStationAreas } from './stationAreas.ts';

const route = loadRoute();
const path = createTrackPath(route);
const stations = otherStationAreas(route);
const layout = createCityLayout(route, path, stations);
const { lots, buildings } = chunkContent(layout, 0, route.length, true, true);

const range = (lot: Lot) => (lot.side === 1 ? [lot.inner, lot.outer] : [-lot.outer, -lot.inner]) as [number, number];

describe('city layout', () => {
  it('fills the line with a city', () => {
    expect(lots.length).toBeGreaterThan(10000);
    const kinds = new Set(buildings.map((b) => b.kind));
    for (const k of ['house', 'apartment', 'mansion', 'mixed', 'office', 'tower']) expect(kinds).toContain(k);
  });

  it('owns the land inside a curve up to its centre', () => {
    // Left curve R600 round s 890, right curve R500 round s 2010.
    expect(layout.land.frame.ownedLimit(890, 1)).toBeGreaterThan(540);
    expect(layout.land.frame.ownedLimit(890, 1)).toBeLessThan(620);
    expect(layout.land.frame.ownedLimit(2010, -1)).toBeGreaterThan(450);
    expect(layout.land.frame.ownedLimit(2010, -1)).toBeLessThan(520);
  });

  it('keeps lots off the railway land', () => {
    let bad = 0;
    for (const lot of lots) {
      const [lo, hi] = range(lot);
      for (const s of [lot.sa + 0.5, (lot.sa + lot.sb) / 2, lot.sb - 0.5]) {
        if (s < 0 || s > route.length) continue;
        for (const iv of layout.land.railway.at(s)) if (lo < iv.hi - 0.01 && hi > iv.lo + 0.01) bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('keeps lots off the stations of other lines', () => {
    expect(stations.length).toBeGreaterThan(0);
    const inside = lots.filter((lot) => {
      const [lo, hi] = range(lot);
      return stations.some((r) => lot.sa < r.s1 && lot.sb > r.s0 && lo < Math.max(r.l0, r.l1) && hi > Math.min(r.l0, r.l1));
    });
    expect(inside).toEqual([]);
  });

  it('never lets two lots overlap', () => {
    const sorted = lots.map((lot) => ({ lot, r: range(lot) })).sort((a, b) => a.lot.sa - b.lot.sa);
    let active: typeof sorted = [];
    let overlaps = 0;
    for (const cur of sorted) {
      active = active.filter((o) => o.lot.sb > cur.lot.sa + 0.01);
      for (const o of active) if (o.r[0] < cur.r[1] - 0.01 && cur.r[0] < o.r[1] - 0.01) overlaps++;
      active.push(cur);
    }
    expect(overlaps).toBe(0);
  });

  it('builds the same city every time', () => {
    const again = createCityLayout(route, path, stations);
    const a = chunkContent(layout, 1500, 1750);
    const b = chunkContent(again, 1500, 1750);
    expect(b.buildings).toEqual(a.buildings);
  });

  it('keeps buildings to sensible heights', () => {
    const odd = buildings.filter(
      (b) =>
        b.height < 4 ||
        b.height > 260 ||
        ((b.kind === 'house' || b.kind === 'apartment') && b.floors > 3) ||
        (b.kind === 'house' && Math.max(b.halfAlong, b.halfAcross) * 2 > 14),
    );
    expect(odd).toEqual([]);
  });
});

describe('city geometry', () => {
  it('writes valid indexed geometry', () => {
    const w = new MeshWriter();
    for (const b of chunkContent(layout, 1500, 1750).buildings) writeBuilding(w, b);
    const g = w.toGeometry();
    const n = g.getAttribute('position').count;
    const index = g.getIndex()!;
    expect(index.count % 3).toBe(0);
    expect(Math.max(...index.array)).toBeLessThan(n);
    expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true);
  });
});
