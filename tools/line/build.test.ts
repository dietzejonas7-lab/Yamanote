import { describe, expect, it } from 'vitest';
import { buildLine } from './build.ts';
import { offsetFromKeys } from './sideTracksBuild.ts';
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

  it('refuses a definition with tracks too close together', () => {
    const bad = { ...LINE, tracks: [{ name: 'x', line: 'parallel' as const, forward: true, keys: [{ s: 0, offset: 3 }] }] };
    expect(() => buildLine(bad)).toThrow(/closer than/);
  });
});
