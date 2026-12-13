import { describe, expect, it } from 'vitest';
import { chunkBounds, chunkCount, wantedChunks } from './chunkRange.ts';

describe('chunk range', () => {
  it('splits the track into fixed chunks with a shorter last one', () => {
    expect(chunkCount(4963, 250)).toBe(20);
    expect(chunkBounds(19, 4963, 250)).toEqual({ s0: 4750, s1: 4963 });
  });

  it('returns the chunks around s, nearest first', () => {
    expect(wantedChunks(1000, 4963, 250, 300, 600)).toEqual([4, 3, 5, 2, 6]);
  });

  it('clamps at both track ends', () => {
    expect(wantedChunks(0, 4963, 250, 300, 300)).toEqual([0, 1]);
    expect(wantedChunks(4960, 4963, 250, 300, 600)).toEqual([19, 18]);
  });
});
