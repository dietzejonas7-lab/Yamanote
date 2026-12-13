/**
 * Joins OSM ways into continuous node sequences.
 * - chainWays: ordered route members (PTv2 relations list ways in travel order).
 * - joinRings: unordered multipolygon member ways into closed rings.
 */

export interface WayRef {
  id: number;
  nodes: readonly number[];
}

export interface ChainSpan {
  wayId: number;
  /** Index range of the way inside the chained node list (inclusive). */
  from: number;
  to: number;
}

export interface Chain {
  nodes: number[];
  spans: ChainSpan[];
}

/**
 * Chains ways in the given order, reversing ways where needed. A way that
 * does not connect to the previous one starts a new chain.
 */
export function chainWays(ways: readonly WayRef[]): Chain[] {
  const chains: Chain[] = [];
  let cur: Chain | undefined;
  for (let i = 0; i < ways.length; i++) {
    const w = ways[i]!;
    if (w.nodes.length < 2) continue;
    if (cur) {
      const end = cur.nodes[cur.nodes.length - 1];
      let nodes: readonly number[] | undefined;
      if (w.nodes[0] === end) nodes = w.nodes;
      else if (w.nodes[w.nodes.length - 1] === end) nodes = [...w.nodes].reverse();
      if (nodes) {
        const from = cur.nodes.length - 1;
        cur.nodes.push(...nodes.slice(1));
        cur.spans.push({ wayId: w.id, from, to: cur.nodes.length - 1 });
        continue;
      }
    }
    // Start a new chain; orient the first way towards the next one if possible.
    let nodes = [...w.nodes];
    const next = ways[i + 1];
    if (next && (nodes[0] === next.nodes[0] || nodes[0] === next.nodes[next.nodes.length - 1])) {
      nodes = nodes.reverse();
    }
    cur = { nodes, spans: [{ wayId: w.id, from: 0, to: nodes.length - 1 }] };
    chains.push(cur);
  }
  return chains;
}

/** Joins ways into closed rings (node lists with first === last). Open leftovers are dropped. */
export function joinRings(ways: readonly WayRef[]): number[][] {
  const pending = ways.filter((w) => w.nodes.length >= 2).map((w) => [...w.nodes]);
  const rings: number[][] = [];
  while (pending.length > 0) {
    let ring = pending.shift()!;
    let grown = true;
    while (ring[0] !== ring[ring.length - 1] && grown) {
      grown = false;
      const end = ring[ring.length - 1];
      for (let i = 0; i < pending.length; i++) {
        const w = pending[i]!;
        if (w[0] === end) ring = [...ring, ...w.slice(1)];
        else if (w[w.length - 1] === end) ring = [...ring, ...[...w].reverse().slice(1)];
        else continue;
        pending.splice(i, 1);
        grown = true;
        break;
      }
    }
    if (ring.length >= 4 && ring[0] === ring[ring.length - 1]) rings.push(ring);
  }
  return rings;
}
