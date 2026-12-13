import { describe, expect, it } from 'vitest';
import { indexElements } from './osm.ts';

describe('indexElements', () => {
  it('indexes by type and id and merges repeated elements', () => {
    const idx = indexElements([
      { type: 'node', id: 1, lat: 35, lon: 139 },
      { type: 'node', id: 1, lat: 35, lon: 139, tags: { railway: 'switch' } },
      { type: 'way', id: 10, nodes: [1, 2], tags: { railway: 'rail' } },
      { type: 'relation', id: 100, members: [{ type: 'way', ref: 10, role: '' }] },
    ]);
    expect(idx.nodes.size).toBe(1);
    expect(idx.nodes.get(1)?.tags?.railway).toBe('switch');
    expect(idx.ways.get(10)?.nodes).toEqual([1, 2]);
    expect(idx.relations.get(100)?.members).toHaveLength(1);
  });
});
