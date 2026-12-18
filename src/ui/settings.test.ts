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

  it('keeps sound on unless switched off', () => {
    expect(DEFAULT_SETTINGS.sound).toBe(true);
    expect(parseSettings('{"orientation":"portrait"}').sound).toBe(true);
    expect(parseSettings('{"sound":false}').sound).toBe(false);
    expect(parseSettings('{"sound":"no"}').sound).toBe(true);
  });

  it('keeps the train windows see-through unless closed', () => {
    expect(DEFAULT_SETTINGS.clearWindows).toBe(true);
    expect(parseSettings('{"sound":false}').clearWindows).toBe(true);
    expect(parseSettings('{"clearWindows":false}').clearWindows).toBe(false);
    expect(parseSettings('{"clearWindows":0}').clearWindows).toBe(true);
  });

  it('round-trips through a storage', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    saveSettings({ orientation: 'landscape', sound: false, clearWindows: false }, storage);
    expect(loadSettings(storage)).toEqual({ orientation: 'landscape', sound: false, clearWindows: false });
  });
});
