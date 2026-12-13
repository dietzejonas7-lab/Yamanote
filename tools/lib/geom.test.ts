import { describe, expect, it } from 'vitest';
import {
  catmullRomDensify,
  cumulativeLengths,
  gaussianSmooth,
  pointAt,
  projectOnPolyline,
  radiusAt,
  resample,
  type P2,
} from './geom.ts';

const northward: P2[] = [
  { x: 0, z: 0 },
  { x: 0, z: -10 },
  { x: 0, z: -25 },
];

function arc(radius: number, degrees: number, n: number): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((degrees * i) / n) * (Math.PI / 180);
    pts.push({ x: radius - radius * Math.cos(a), z: -radius * Math.sin(a) });
  }
  return pts;
}

describe('polyline basics', () => {
  it('computes cumulative lengths and interpolates by arc length', () => {
    const cum = cumulativeLengths(northward);
    expect(cum).toEqual([0, 10, 25]);
    expect(pointAt(northward, cum, 17.5)).toEqual({ x: 0, z: -17.5 });
    expect(pointAt(northward, cum, -3)).toEqual({ x: 0, z: 0 });
  });

  it('resamples every metre and keeps the exact end point', () => {
    const { points, length } = resample(northward, 1);
    expect(length).toBe(25);
    expect(points).toHaveLength(26);
    expect(points[7]).toEqual({ x: 0, z: -7 });
    expect(points.at(-1)).toEqual({ x: 0, z: -25 });
  });
});

describe('projectOnPolyline', () => {
  const cum = cumulativeLengths(northward);

  it('returns s and a positive offset for points west (left) of a northbound line', () => {
    const p = projectOnPolyline(northward, cum, { x: -2, z: -12 });
    expect(p.s).toBeCloseTo(12, 9);
    expect(p.offset).toBeCloseTo(2, 9);
  });

  it('returns a negative offset for points east (right) of a northbound line', () => {
    expect(projectOnPolyline(northward, cum, { x: 3, z: -5 }).offset).toBeCloseTo(-3, 9);
  });
});

describe('catmullRomDensify', () => {
  it('passes through every input vertex and reports their dense indices', () => {
    const pts = arc(400, 30, 6);
    const { points, vertexIndex } = catmullRomDensify(pts, 0.5);
    vertexIndex.forEach((di, i) => expect(points[di]).toEqual(pts[i]));
    for (let i = 1; i < points.length; i++) {
      expect(Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.z - points[i - 1]!.z)).toBeLessThan(0.51);
    }
  });

  it('keeps a straight line straight', () => {
    const { points } = catmullRomDensify(northward, 1);
    for (const p of points) expect(Math.abs(p.x)).toBeLessThan(1e-9);
  });

  it('reconstructs a sparse circular arc far closer than the chord polygon', () => {
    // 5° per segment (35 m chords): the straight chords deviate up to 0.38 m.
    const r = 400;
    const chordSag = r * (1 - Math.cos((2.5 * Math.PI) / 180));
    const { points } = catmullRomDensify(arc(r, 30, 6), 0.5);
    for (const p of points) {
      expect(Math.abs(Math.hypot(p.x - r, p.z) - r)).toBeLessThan(chordSag / 20);
    }
  });
});

describe('radiusAt', () => {
  it('measures the radius of an arc and Infinity on straight track', () => {
    const pts = arc(300, 40, 400);
    const cum = cumulativeLengths(pts);
    expect(radiusAt(pts, cum, cum.at(-1)! / 2, 10)).toBeCloseTo(300, 0);
    const sCum = cumulativeLengths(northward);
    expect(radiusAt(northward, sCum, 12, 5)).toBe(Infinity);
  });
});

describe('gaussianSmooth', () => {
  it('keeps straight lines and end points unchanged', () => {
    const line = resample([{ x: 0, z: 0 }, { x: 30, z: -40 }], 1).points;
    const sm = gaussianSmooth(line, 10);
    sm.forEach((p, i) => {
      expect(p.x).toBeCloseTo(line[i]!.x, 9);
      expect(p.z).toBeCloseTo(line[i]!.z, 9);
    });
  });

  it('shrinks a circle by about sigma² / (2R) and removes local jitter', () => {
    const r = 400;
    const clean = resample(arc(r, 40, 400), 1).points;
    // Add ±0.3 m alternating jitter every 10 m (typical OSM node noise).
    const noisy = clean.map((p, i) => {
      const j = Math.floor(i / 10) % 2 === 0 ? 0.3 : -0.3;
      const d = Math.hypot(p.x - r, p.z);
      return { x: r + ((p.x - r) * (d + j)) / d, z: (p.z * (d + j)) / d };
    });
    const sm = gaussianSmooth(noisy, 10);
    const mid = sm.slice(60, -60);
    for (const p of mid) {
      expect(Math.abs(r - Math.hypot(p.x - r, p.z) - (10 * 10) / (2 * r))).toBeLessThan(0.05);
    }
  });
});
