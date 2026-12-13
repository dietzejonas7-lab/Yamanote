import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings, parseSettings, saveSettings } from './settings.ts';

describe('settings', () => {
  it('defaults to portrait', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.orientation).toBe('portrait');
  });

  it('accepts landscape and ignores invalid values', () => {
    expect(parseSettings('{"orientation":"landscape"}').orientation).toBe('landscape');
    expect(parseSettings('{"orientation":"sideways"}').orientation).toBe('portrait');
    expect(parseSettings('not json').orientation).toBe('portrait');
  });

  it('round-trips through a storage', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    saveSettings({ orientation: 'landscape' }, storage);
    expect(loadSettings(storage).orientation).toBe('landscape');
  });
});
