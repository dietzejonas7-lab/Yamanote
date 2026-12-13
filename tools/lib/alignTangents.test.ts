import { describe, expect, it } from 'vitest';
import { elementStarts, resolve } from './alignGeom.ts';
import { chainFromTangents, intersect, tangentLength } from './alignTangents.ts';

describe('tangentLength', () => {
  it('is R·tan(Δ/2) without transitions and grows by about half a transition with them', () => {
    const d = (30 * Math.PI) / 180;
    expect(tangentLength({ radius: 500, transition: 0 }, d)).toBeCloseTo(500 * Math.tan(d / 2), 9);
    const withT = tangentLength({ radius: 500, transition: 40 }, d);
    expect(withT - 500 * Math.tan(d / 2)).toBeGreaterThan(19.9);
    expect(withT - 500 * Math.tan(d / 2)).toBeLessThan(20.2);
  });
});

describe('chainFromTangents', () => {
  // East along z = 0, then a left turn of 30° through the PI at (500, 0).
  const phi2 = (30 * Math.PI) / 180;
  const lines = [
    { x: 0, z: 0, phi: 0 },
    { x: 500, z: 0, phi: phi2 },
  ];
  const end = { x: 500 + 400 * Math.cos(phi2), z: -400 * Math.sin(phi2) };

  it('builds a curve that touches both straights', () => {
    expect(intersect(lines[0]!, lines[1]!).x).toBeCloseTo(500, 9);
    const chain = chainFromTangents(lines, [{ radius: 600, transition: 50 }], { x: 0, z: 3 }, end)!;
    expect(chain.elements.map((e) => e.kind)).toEqual(['straight', 'transition', 'arc', 'transition', 'straight']);
    const starts = elementStarts(chain.start, resolve(chain.elements));
    const last = starts[starts.length - 1]!;
    expect(last.phi).toBeCloseTo(phi2, 9);
    expect(last.x).toBeCloseTo(end.x, 6);
    expect(last.z).toBeCloseTo(end.z, 6);
    expect(chain.start).toMatchObject({ x: 0, z: 0 });
  });

  it('shrinks a curve that does not fit between its straights', () => {
    const chain = chainFromTangents(lines, [{ radius: 5000, transition: 50 }], { x: 300, z: 0 }, end)!;
    expect(chain.elements[0]!.length).toBeLessThan(0.5); // shrunk to fit, with a small margin
    expect(1 / chain.elements[2]!.kappa).toBeLessThan(5000);
  });

  it('rejects lines that do not meet in travel order', () => {
    expect(chainFromTangents(lines, [{ radius: 600, transition: 50 }], { x: 700, z: 0 }, end)).toBeNull();
  });
});
