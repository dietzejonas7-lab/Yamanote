import { describe, expect, it } from 'vitest';
import { crossSection } from './crossSection.ts';
import { cumulativeLengths, type P2 } from './geom.ts';

describe('crossSection', () => {
  // Our track runs north along x = 0.
  const track: P2[] = [{ x: 0, z: 0 }, { x: 0, z: -100 }];
  const cum = cumulativeLengths(track);

  it('orders crossings from left (west) to right (east)', () => {
    const res = crossSection(track, cum, 50, [
      { label: 'east track', points: [{ x: 4, z: 0 }, { x: 4, z: -100 }] },
      { label: 'west track', points: [{ x: -9, z: 0 }, { x: -9, z: -100 }] },
      {
        label: 'platform',
        closed: true,
        points: [{ x: -2, z: -10 }, { x: -2, z: -90 }, { x: -7, z: -90 }, { x: -7, z: -10 }],
      },
    ], 20);
    expect(res.map((c) => c.label)).toEqual(['west track', 'platform', 'platform', 'east track']);
    expect(res[0]!.offset).toBeCloseTo(9, 9);
    expect(res[3]!.offset).toBeCloseTo(-4, 9);
  });

  it('ignores features beyond the half width', () => {
    const res = crossSection(track, cum, 50, [{ label: 'far', points: [{ x: 30, z: 0 }, { x: 30, z: -100 }] }], 20);
    expect(res).toEqual([]);
  });
});
