import { describe, expect, it } from 'vitest';
import { parseParams } from './params.ts';

describe('parseParams', () => {
  it('defaults to no start position and normal mode', () => {
    expect(parseParams('')).toEqual({ startS: undefined, auto: false, shot: false, outside: false, flowers: false, rear: false, doors: false, free: false, freePose: undefined });
  });

  it('reads the start position and shot flag', () => {
    expect(parseParams('?s=250.5&shot&auto&outside&flowers&rear&doors')).toEqual({ startS: 250.5, auto: true, shot: true, outside: true, flowers: true, rear: true, doors: true, free: false, freePose: undefined });
  });

  it('ignores invalid positions', () => {
    expect(parseParams('?s=abc').startS).toBeUndefined();
    expect(parseParams('?s=-5').startS).toBeUndefined();
    expect(parseParams('?s=').startS).toBeUndefined();
    expect(parseParams('?s=0').startS).toBe(0);
  });

  it('reads the free camera and its pose', () => {
    expect(parseParams('?free').free).toBe(true);
    expect(parseParams('?free').freePose).toBeUndefined();
    expect(parseParams('?free=2000,-30,1.6,90,-5').freePose).toEqual([2000, -30, 1.6, 90, -5]);
    expect(parseParams('?free=1,2').freePose).toBeUndefined();
  });
});
