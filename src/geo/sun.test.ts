import { describe, expect, it } from 'vitest';
import { ORIGIN } from './origin.ts';
import { sunDirection, sunPosition } from './sun.ts';

describe('sunPosition', () => {
  it('stands at 90° − latitude in the south at solar noon on the equinox', () => {
    // Tokyo solar noon ≈ 11:46 JST (02:46 UTC) on 20 March.
    const p = sunPosition(new Date(Date.UTC(2026, 2, 20, 2, 46)), ORIGIN);
    // The equinox falls in the afternoon (UTC), declination still ≈ −0.5°.
    expect(Math.abs(p.elevation - (90 - ORIGIN.lat))).toBeLessThan(1);
    expect(Math.abs(p.azimuth - 180)).toBeLessThan(2);
  });

  it('is lower in winter, in the south-east before noon', () => {
    const p = sunPosition(new Date(Date.UTC(2026, 11, 21, 2, 0)), ORIGIN); // 11:00 JST
    expect(p.elevation).toBeGreaterThan(25);
    expect(p.elevation).toBeLessThan(90 - ORIGIN.lat - 23.44 + 0.5);
    expect(p.azimuth).toBeGreaterThan(150);
    expect(p.azimuth).toBeLessThan(180);
  });

  it('is below the horizon at midnight', () => {
    expect(sunPosition(new Date(Date.UTC(2026, 5, 21, 15, 0)), ORIGIN).elevation).toBeLessThan(0);
  });

  it('points south in the game axes when the sun is in the south', () => {
    const [x, y, z] = sunDirection({ elevation: 30, azimuth: 180 });
    expect(x).toBeCloseTo(0, 9);
    expect(y).toBeCloseTo(0.5, 9);
    expect(z).toBeGreaterThan(0.8);
  });
});
