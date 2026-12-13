import { describe, expect, it } from 'vitest';
import { chainWays, joinRings } from './chain.ts';

describe('chainWays', () => {
  it('chains ordered ways and reverses where needed', () => {
    const [chain, ...rest] = chainWays([
      { id: 1, nodes: [2, 1] }, // reversed relative to the route
      { id: 2, nodes: [2, 3, 4] },
      { id: 3, nodes: [6, 5, 4] }, // reversed
    ]);
    expect(rest).toHaveLength(0);
    expect(chain?.nodes).toEqual([1, 2, 3, 4, 5, 6]);
    expect(chain?.spans).toEqual([
      { wayId: 1, from: 0, to: 1 },
      { wayId: 2, from: 1, to: 3 },
      { wayId: 3, from: 3, to: 5 },
    ]);
  });

  it('starts a new chain at a gap', () => {
    const chains = chainWays([
      { id: 1, nodes: [1, 2] },
      { id: 2, nodes: [7, 8] },
      { id: 3, nodes: [8, 9] },
    ]);
    expect(chains.map((c) => c.nodes)).toEqual([[1, 2], [7, 8, 9]]);
  });
});

describe('joinRings', () => {
  it('joins unordered, partly reversed ways into a closed ring', () => {
    const rings = joinRings([
      { id: 1, nodes: [1, 2, 3] },
      { id: 2, nodes: [1, 4] },
      { id: 3, nodes: [4, 3] },
    ]);
    expect(rings).toEqual([[1, 2, 3, 4, 1]]);
  });

  it('keeps already closed ways and drops open leftovers', () => {
    expect(joinRings([{ id: 1, nodes: [1, 2, 3, 1] }, { id: 2, nodes: [5, 6] }])).toEqual([[1, 2, 3, 1]]);
  });
});
