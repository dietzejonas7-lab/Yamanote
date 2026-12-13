/**
 * Start overlay: browsers only allow fullscreen and orientation lock after a
 * user gesture. When the app is launched as an installed PWA it is already
 * fullscreen and the overlay is skipped.
 */

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches
  );
}

async function enterFullscreenPortrait(): Promise<void> {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    }
  } catch {
    // Not supported (e.g. iOS Safari); the app still works in the browser tab.
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (o: 'portrait') => Promise<void>;
    };
    await orientation.lock?.('portrait');
  } catch {
    // Orientation lock is only allowed in fullscreen on Android; ignore elsewhere.
  }
}

/** Shows the start overlay (unless skipped) and resolves once the user tapped it. */
export function waitForStart(overlay: HTMLElement, skip: boolean): Promise<void> {
  if (skip || isStandalone()) {
    overlay.hidden = true;
    return Promise.resolve();
  }
  overlay.hidden = false;
  return new Promise((resolve) => {
    overlay.addEventListener(
      'pointerup',
      () => {
        overlay.hidden = true;
        void enterFullscreenPortrait();
        resolve();
      },
      { once: true },
    );
  });
}
