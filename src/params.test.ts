import { describe, expect, it } from 'vitest';
import { parseParams } from './params.ts';

describe('parseParams', () => {
  it('defaults to no start position and normal mode', () => {
    expect(parseParams('')).toEqual({ startS: undefined, auto: false, shot: false, outside: false, flowers: false, rear: false, doors: false });
  });

  it('reads the start position and shot flag', () => {
    expect(parseParams('?s=250.5&shot&auto&outside&flowers&rear&doors')).toEqual({ startS: 250.5, auto: true, shot: true, outside: true, flowers: true, rear: true, doors: true });
  });

  it('ignores invalid positions', () => {
    expect(parseParams('?s=abc').startS).toBeUndefined();
    expect(parseParams('?s=-5').startS).toBeUndefined();
    expect(parseParams('?s=').startS).toBeUndefined();
    expect(parseParams('?s=0').startS).toBe(0);
  });
});
