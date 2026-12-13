import { describe, expect, it } from 'vitest';
import { type Chain, sampleChain } from './alignGeom.ts';
import { findPlateaus, headings } from './alignInit.ts';
import { ALIGNMENT_TOLERANCE_M, alignmentElements, fitAlignment, straightLineDeviation } from './alignment.ts';
import type { P2 } from './geom.ts';

/** OSM-like nodes: every `spacing` metres along the line, with deterministic scatter. */
function nodesAlong(line: Chain, spacing: number, scatter: number): P2[] {
  const pts = sampleChain(line, spacing);
  return pts.map((p, i) => ({ x: p.x + scatter * Math.sin(i * 1.7), z: p.z + scatter * Math.cos(i * 2.3) }));
}

// Straight – transition – left arc R 500 – transition – straight, heading north-east.
const curve: Chain = {
  start: { x: 0, z: 0, phi: 0.7 },
  elements: [
    { kind: 'straight', length: 300, kappa: 0 },
    { kind: 'transition', length: 40, kappa: 0 },
    { kind: 'arc', length: 150, kappa: 1 / 500 },
    { kind: 'transition', length: 40, kappa: 0 },
    { kind: 'straight', length: 300, kappa: 0 },
  ],
};

describe('findPlateaus', () => {
  it('finds the runs of constant heading around a ramp', () => {
    const phi = [
      ...new Array<number>(50).fill(0),
      ...Array.from({ length: 30 }, (_, i) => (0.1 * (i + 1)) / 30),
      ...new Array<number>(40).fill(0.1),
    ];
    expect(findPlateaus(phi, 0.001, 10)).toEqual([
      [0, 49],
      [79, 119],
    ]);
  });

  it('unwraps headings across ±π', () => {
    const pts = Array.from({ length: 20 }, (_, i) => ({ x: -i, z: 0.01 * (i % 2) }));
    const phi = headings(pts, 2);
    expect(Math.max(...phi) - Math.min(...phi)).toBeLessThan(0.1);
  });
});

describe('fitAlignment', () => {
  it('recovers a real curve with its radius', () => {
    const fit = fitAlignment(nodesAlong(curve, 20, 0.15));
    const arcs = fit.chain.elements.filter((e) => e.kind === 'arc');
    expect(arcs).toHaveLength(1);
    expect(1 / arcs[0]!.kappa).toBeGreaterThan(480);
    expect(1 / arcs[0]!.kappa).toBeLessThan(520);
    expect(Math.max(...fit.nodeOffsets.map(Math.abs))).toBeLessThan(0.3);
  });

  it('turns wiggles smaller than the tolerance into one straight', () => {
    // 1 km straight with ±0.6 m waves of 250 m length (like OSM tracing noise).
    const nodes = Array.from({ length: 101 }, (_, i) => ({
      x: i * 10,
      z: 0.6 * Math.sin((2 * Math.PI * i * 10) / 250),
    }));
    const fit = fitAlignment(nodes);
    expect(fit.chain.elements.filter((e) => e.kind === 'arc')).toHaveLength(0);
    expect(Math.max(...fit.nodeOffsets.map(Math.abs))).toBeLessThanOrEqual(ALIGNMENT_TOLERANCE_M);
  });

  it('lists contiguous elements for the route file', () => {
    const els = alignmentElements(curve);
    expect(els.map((e) => e.kind)).toEqual(['straight', 'transition', 'arc', 'transition', 'straight']);
    expect(els[2]).toMatchObject({ s0: 340, length: 150, k0: 0.002, k1: 0.002 });
    expect(els[3]).toMatchObject({ k0: 0.002, k1: 0 });
  });
});

describe('straightLineDeviation', () => {
  it('is zero on a straight and grows with the curve', () => {
    const pts = sampleChain(curve, 1);
    expect(straightLineDeviation(pts, 1, 0, 300)).toBeLessThan(1e-6);
    expect(straightLineDeviation(pts, 1, 0, 830)).toBeGreaterThan(10);
  });
});
