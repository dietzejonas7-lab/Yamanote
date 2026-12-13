import { describe, expect, it } from 'vitest';
import { createEnuProjection, enuToWorld } from './enu.ts';
import { ORIGIN } from './origin.ts';
import { projection } from './project.ts';

const DEG = Math.PI / 180;

// Length of one degree on the WGS84 ellipsoid (standard series expansions).
function metresPerDegLat(latDeg: number): number {
  const p = latDeg * DEG;
  return 111132.92 - 559.82 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p) - 0.0023 * Math.cos(6 * p);
}
function metresPerDegLon(latDeg: number): number {
  const p = latDeg * DEG;
  return 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p) + 0.118 * Math.cos(5 * p);
}

describe('ENU projection', () => {
  it('maps the origin to (0, 0, 0)', () => {
    const p = projection.forward(ORIGIN);
    expect(p.east).toBeCloseTo(0, 6);
    expect(p.north).toBeCloseTo(0, 6);
    expect(p.up).toBeCloseTo(0, 6);
  });

  it('matches the length of a latitude step', () => {
    const d = 0.001;
    const p = projection.forward({ lat: ORIGIN.lat + d, lon: ORIGIN.lon });
    expect(Math.abs(p.east)).toBeLessThan(1e-6);
    expect(p.north).toBeCloseTo(metresPerDegLat(ORIGIN.lat + d / 2) * d, 2);
  });

  it('matches the length of a longitude step', () => {
    const d = 0.001;
    const p = projection.forward({ lat: ORIGIN.lat, lon: ORIGIN.lon + d });
    expect(p.east).toBeCloseTo(metresPerDegLon(ORIGIN.lat) * d, 2);
    // Tangent plane: a point due east lies slightly north of the plane's east axis.
    expect(Math.abs(p.north)).toBeLessThan(0.01);
  });

  it('keeps a 2 km meridian distance within 0.5 m of the ellipsoid arc', () => {
    const dLat = 1000 / metresPerDegLat(ORIGIN.lat);
    const a = projection.forward({ lat: ORIGIN.lat - dLat, lon: ORIGIN.lon });
    const b = projection.forward({ lat: ORIGIN.lat + dLat, lon: ORIGIN.lon });
    expect(Math.abs(b.north - a.north - 2000)).toBeLessThan(0.5);
  });

  it('round-trips forward → inverse within 0.1 mm over 10 km', () => {
    const proj = createEnuProjection(ORIGIN);
    for (const [dLat, dLon] of [
      [0.05, -0.08],
      [-0.06, 0.03],
      [0.0123, 0.0045],
    ] as const) {
      const p = { lat: ORIGIN.lat + dLat, lon: ORIGIN.lon + dLon };
      const enu = proj.forward(p);
      const back = proj.forward(proj.inverse(enu.east, enu.north));
      expect(Math.hypot(back.east - enu.east, back.north - enu.north)).toBeLessThan(1e-4);
    }
  });

  it('maps ENU to Three.js axes (north = -z)', () => {
    expect(enuToWorld({ east: 3, north: 5 })).toEqual({ x: 3, z: -5 });
  });
});
