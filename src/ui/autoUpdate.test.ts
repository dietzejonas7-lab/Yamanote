import { describe, expect, it } from 'vitest';
import { parseBuild, shouldUpdate, updateUrl } from './autoUpdate.ts';

describe('auto update', () => {
  it('reads the build id from version.json', () => {
    expect(parseBuild({ build: 'abc123' })).toBe('abc123');
    expect(parseBuild({ build: '' })).toBeUndefined();
    expect(parseBuild(null)).toBeUndefined();
    expect(parseBuild('abc')).toBeUndefined();
  });

  it('updates only to a different build, once per build', () => {
    expect(shouldUpdate('a', 'a', null)).toBe(false);
    expect(shouldUpdate('a', undefined, null)).toBe(false);
    expect(shouldUpdate('a', 'b', null)).toBe(true);
    expect(shouldUpdate('a', 'b', 'b')).toBe(false);
    expect(shouldUpdate('a', 'c', 'b')).toBe(true);
  });

  it('keeps the other parameters and replaces an old version', () => {
    expect(updateUrl('https://x.io/Yamanote/?s=900&auto', 'b2')).toBe('https://x.io/Yamanote/?s=900&auto=&v=b2');
    expect(updateUrl('https://x.io/Yamanote/?v=a1', 'b2')).toBe('https://x.io/Yamanote/?v=b2');
  });
});
