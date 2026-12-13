import { describe, expect, it } from 'vitest';
import { parseParams } from './params.ts';

describe('parseParams', () => {
  it('defaults to s = 0 and normal mode', () => {
    expect(parseParams('')).toEqual({ startS: 0, shot: false });
  });

  it('reads the start position and shot flag', () => {
    expect(parseParams('?s=250.5&shot')).toEqual({ startS: 250.5, shot: true });
  });

  it('ignores invalid positions', () => {
    expect(parseParams('?s=abc').startS).toBe(0);
    expect(parseParams('?s=-5').startS).toBe(0);
  });
});
