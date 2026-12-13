/**
 * Fullscreen and orientation lock. Browsers allow both only after a user
 * gesture (or in an installed PWA); failures are expected and harmless.
 */
import type { OrientationSetting } from './settings.ts';

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

/** Must be called from a user gesture (tap). */
export async function enterFullscreen(): Promise<void> {
  if (document.fullscreenElement || isStandalone()) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    // Not supported (e.g. iOS Safari): the app still works in the browser tab.
  }
}

/** Locks the screen to the chosen orientation; false if the browser refuses. */
export async function lockOrientation(o: OrientationSetting): Promise<boolean> {
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (o: 'portrait' | 'landscape') => Promise<void>;
  };
  try {
    if (!orientation.lock) return false;
    await orientation.lock(o);
    return true;
  } catch {
    return false;
  }
}

/** Shows the start overlay (unless skipped) and resolves once the user tapped it. */
export function waitForStart(
  overlay: HTMLElement,
  skip: boolean,
  orientation: () => OrientationSetting,
): Promise<void> {
  if (skip || isStandalone()) {
    overlay.hidden = true;
    if (!skip) void lockOrientation(orientation());
    return Promise.resolve();
  }
  overlay.hidden = false;
  return new Promise((resolve) => {
    overlay.addEventListener(
      'pointerup',
      () => {
        overlay.hidden = true;
        void enterFullscreen().then(() => lockOrientation(orientation()));
        resolve();
      },
      { once: true },
    );
  });
}
