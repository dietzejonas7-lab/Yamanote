/** Persistent user settings (localStorage). */

export type OrientationSetting = 'portrait' | 'landscape';

export interface Settings {
  orientation: OrientationSetting;
  /** Sound on or off. */
  sound: boolean;
  /** Train windows see-through (rooms visible inside) or closed dark glass. */
  clearWindows: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({ orientation: 'portrait', sound: true, clearWindows: true });

const KEY = 'yamanote.settings.v1';

/** Parses stored JSON; unknown or broken values fall back to the defaults. */
export function parseSettings(json: string | null): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (!json) return out;
  try {
    const raw = JSON.parse(json) as Partial<Record<keyof Settings, unknown>>;
    if (raw.orientation === 'portrait' || raw.orientation === 'landscape') out.orientation = raw.orientation;
    if (typeof raw.sound === 'boolean') out.sound = raw.sound;
    if (typeof raw.clearWindows === 'boolean') out.clearWindows = raw.clearWindows;
  } catch {
    // keep defaults
  }
  return out;
}

export function loadSettings(storage: Pick<Storage, 'getItem'> = localStorage): Settings {
  try {
    return parseSettings(storage.getItem(KEY));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // storage unavailable (private mode): settings last for this session only
  }
}
