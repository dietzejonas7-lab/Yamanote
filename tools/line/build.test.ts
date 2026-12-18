import { describe, expect, it } from 'vitest';
import { buildLine } from './build.ts';
import { offsetFromKeys, parallelOffsets } from './sideTracksBuild.ts';
import { LINE } from './definition.ts';

describe('line builder', () => {
  it('builds the line definition within the design values', () => {
    const { route } = buildLine(LINE);
    expect(route.stations.map((s) => s.nameEn)).toEqual(['Chiyobashi', 'Hanamizaka', 'Aobacho']);
    const full = route.sideTracks.filter((t) => t.s0 === 0 && t.offsets.length === Math.floor(route.length) + 1);
    expect(full).toHaveLength(5);
    expect(route.sideTracks.length).toBeGreaterThan(3);
  });

  it('builds the small main-line station with a main track along each platform', () => {
    const { route } = buildLine(LINE);
    const [st] = route.otherStations;
    expect(st?.nameEn).toBe('Haginohara');
    expect(st?.platforms).toHaveLength(2);
  });

  it('refuses an other-line platform that no track of its line runs along', () => {
    const [st] = LINE.otherStations!;
    const shifted = st!.platforms.map((p) => ({ ...p, left: p.left + 1, right: p.right + 1 }));
    const bad = { ...LINE, otherStations: [{ ...st!, platforms: shifted }] };
    expect(() => buildLine(bad)).toThrow(/no main track along its edges|closer than|through/);
  });

  it('refuses a partial track that runs beside another closer than the track spacing', () => {
    const bad = { ...LINE, tracks: [...LINE.tracks, { name: 'x', line: 'yamanote' as const, forward: true, from: 2000, to: 2100, keys: [{ s: 2000, offset: 2 }] }] };
    expect(() => buildLine(bad)).toThrow(/closer than/);
  });

  it('refuses a switch tighter than a turnout allows', () => {
    const bad = { ...LINE, tracks: [...LINE.tracks, { name: 'x', line: 'yamanote' as const, forward: true, from: 2000, to: 2040, keys: [{ s: 2000, offset: 0 }, { s: 2040, offset: -4 }] }] };
    expect(() => buildLine(bad)).toThrow(/tighter than R 250/);
  });

  it('swings a track out along a smooth ramp and holds it outside the keys', () => {
    const keys = [
      { s: 100, offset: -4 },
      { s: 250, offset: -11 },
    ];
    expect(offsetFromKeys(keys, 0)).toBe(-4);
    expect(offsetFromKeys(keys, 175)).toBeCloseTo(-7.5, 9);
    expect(offsetFromKeys(keys, 300)).toBe(-11);
    // no kink at the ends of the ramp
    expect(offsetFromKeys(keys, 101) - offsetFromKeys(keys, 100)).toBeLessThan(1e-4);
  });

  it('keeps a true parallel at its distance across a steep swing', () => {
    const keys = [
      { s: 100, offset: 0 },
      { s: 600, offset: -300 },
    ];
    const base = Array.from({ length: 701 }, (_, s) => offsetFromKeys(keys, s));
    const par = parallelOffsets(base, -4);
    for (let s = 50; s <= 650; s += 25) {
      let d = Infinity;
      for (let k = 0; k <= 700; k++) d = Math.min(d, Math.hypot(k - s, par[k]! - base[s]!));
      expect(d).toBeGreaterThan(3.95);
      expect(d).toBeLessThan(4.05);
    }
    expect(par[0]).toBe(-4);
    expect(par[700]).toBe(-304);
  });

  it('puts the main-line station out of sight of our line', () => {
    const { route } = buildLine(LINE);
    for (const p of route.otherStations.flatMap((st) => st.platforms)) expect(Math.min(Math.abs(p.left), Math.abs(p.right))).toBeGreaterThan(1400);
  });

  it('refuses a definition with tracks too close together', () => {
    const bad = { ...LINE, tracks: [{ name: 'x', line: 'parallel' as const, forward: true, keys: [{ s: 0, offset: 3 }] }] };
    expect(() => buildLine(bad)).toThrow(/closer than/);
  });
});
