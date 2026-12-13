import { describe, expect, it } from 'vitest';
import {
  advance,
  advanceArc,
  type Chain,
  chainLength,
  elementStarts,
  kappaAt,
  type Pose,
  projectOrdered,
  resolve,
  sampleChain,
  type Segment,
} from './alignGeom.ts';

/** Reference: many tiny arcs with the curvature at their middle. */
function integrate(p: Pose, seg: Segment, t: number): Pose {
  const n = 20000;
  const h = t / n;
  let q = p;
  for (let j = 0; j < n; j++) q = advanceArc(q, kappaAt(seg, (j + 0.5) * h), h);
  return q;
}

describe('advance', () => {
  it('runs a quarter circle exactly (left turn from east to north)', () => {
    const R = 300;
    const p = advanceArc({ x: 0, z: 0, phi: 0 }, 1 / R, (Math.PI / 2) * R);
    expect(p.x).toBeCloseTo(R, 9);
    expect(p.z).toBeCloseTo(-R, 9);
    expect(p.phi).toBeCloseTo(Math.PI / 2, 12);
  });

  it('integrates transition curves to well below a millimetre', () => {
    const p: Pose = { x: 3, z: -2, phi: 1.1 };
    const cases: [Segment, number][] = [
      [{ length: 60, k0: 0, k1: 1 / 400 }, 60],
      [{ length: 60, k0: 1 / 400, k1: 0 }, 35],
      [{ length: 50, k0: 1 / 400, k1: -1 / 500 }, 50],
    ];
    for (const [seg, t] of cases) {
      const a = advance(p, seg, t);
      const b = integrate(p, seg, t);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
      expect(a.phi).toBeCloseTo(b.phi, 12);
    }
  });

  it('continues with the end curvature beyond the end of a segment', () => {
    const seg: Segment = { length: 40, k0: 0, k1: 1 / 300 };
    const p: Pose = { x: 0, z: 0, phi: 0 };
    const end = advance(p, seg, 40);
    const beyond = advance(p, seg, 70);
    const viaArc = advanceArc(end, 1 / 300, 30);
    expect(beyond.x).toBeCloseTo(viaArc.x, 9);
    expect(beyond.z).toBeCloseTo(viaArc.z, 9);
  });
});

describe('chains', () => {
  // Straight 100 m east, transition 40 m, left arc R 400 for 80 m, transition 40 m, straight 100 m.
  const chain: Chain = {
    start: { x: 0, z: 0, phi: 0 },
    elements: [
      { kind: 'straight', length: 100, kappa: 0 },
      { kind: 'transition', length: 40, kappa: 0 },
      { kind: 'arc', length: 80, kappa: 1 / 400 },
      { kind: 'transition', length: 40, kappa: 0 },
      { kind: 'straight', length: 100, kappa: 0 },
    ],
  };

  it('resolves transition curvatures from their neighbours', () => {
    const segs = resolve(chain.elements);
    expect(segs[1]).toMatchObject({ k0: 0, k1: 1 / 400 });
    expect(segs[3]).toMatchObject({ k0: 1 / 400, k1: 0 });
  });

  it('turns by kappa · (arc + transition) and is continuous', () => {
    const starts = elementStarts(chain.start, resolve(chain.elements));
    expect(starts[5]!.phi).toBeCloseTo((80 + 40) / 400, 12);
    const pts = sampleChain(chain, 1);
    expect(pts).toHaveLength(361);
    for (let i = 1; i < pts.length; i++) {
      expect(Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z)).toBeCloseTo(1, 3);
    }
    expect(chainLength(chain)).toBe(360);
  });

  it('projects ordered points back to their position and lateral offset', () => {
    const segs = resolve(chain.elements);
    const starts = elementStarts(chain.start, segs);
    // Points 2 m left of the track at known s (left normal = (-sin phi, -cos phi)).
    const sValues = [10, 120, 180, 250, 330];
    const pts = sValues.map((s) => {
      let e = 0;
      let s0 = 0;
      while (s > s0 + segs[e]!.length) s0 += segs[e++]!.length;
      const p = advance(starts[e]!, segs[e]!, s - s0);
      return { x: p.x - 2 * Math.sin(p.phi), z: p.z - 2 * Math.cos(p.phi) };
    });
    const pr = projectOrdered(segs, starts, pts);
    pr.forEach((q, i) => {
      expect(q.s).toBeCloseTo(sValues[i]!, 6);
      expect(q.offset).toBeCloseTo(2, 6);
    });
  });
});
