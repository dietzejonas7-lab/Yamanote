import { describe, expect, it } from 'vitest';
import { loadRoute } from './route.ts';
import { offsetAt } from './sideTracks.ts';
import { trackEnds } from './trackEnds.ts';

const route = loadRoute();
const ends = trackEnds(route.sideTracks, route.length);

describe('track ends', () => {
  it('finds the switches of the partial tracks and the buffer stops of the sidings', () => {
    expect(ends.filter((e) => e.kind === 'switch').length).toBeGreaterThanOrEqual(6);
    const buffers = ends.filter((e) => e.kind === 'buffer');
    expect(buffers.length).toBeGreaterThanOrEqual(2);
    for (const b of buffers) expect(b.dir).toBe(-1);
  });

  it('puts every switch on the track it branches off', () => {
    for (const e of ends.filter((x) => x.kind === 'switch')) {
      const parentOffset = e.parent ? offsetAt(e.parent, e.s)! : 0;
      expect(Math.abs(parentOffset - e.offset)).toBeLessThan(0.01);
    }
  });

  it('gives the through tracks no ends inside the line', () => {
    const through = route.sideTracks.filter((t) => t.s0 === 0 && t.offsets.length > route.length);
    expect(ends.some((e) => through.includes(e.track))).toBe(false);
  });
});
