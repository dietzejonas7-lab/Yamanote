/**
 * Loads the Playwright copy that is pre-installed in the cloud environment
 * (global NODE_PATH). It is deliberately not a project dependency, because a
 * second Playwright version would not find the pre-installed browser.
 * Only the small API surface used by tools/ is typed here.
 */
import { createRequire } from 'node:module';

export interface PwPage {
  goto(url: string, options?: { waitUntil?: 'load' | 'networkidle' }): Promise<unknown>;
  waitForFunction(fn: string, arg?: unknown, options?: { timeout?: number }): Promise<unknown>;
  screenshot(options: { path: string; omitBackground?: boolean }): Promise<unknown>;
  setContent(html: string): Promise<void>;
  evaluate<T, A>(fn: (arg: A) => T | Promise<T>, arg: A): Promise<T>;
  on(event: 'console' | 'pageerror', handler: (msg: { text?: () => string; message?: string }) => void): void;
  close(): Promise<void>;
}

export interface PwBrowser {
  newPage(options?: {
    viewport?: { width: number; height: number };
    deviceScaleFactor?: number;
  }): Promise<PwPage>;
  close(): Promise<void>;
}

interface Playwright {
  chromium: { launch(options?: { args?: string[] }): Promise<PwBrowser> };
}

export function loadPlaywright(): Playwright {
  const require = createRequire(import.meta.url);
  try {
    return require('playwright') as Playwright;
  } catch (err) {
    throw new Error(
      'Playwright not found. It is expected as a global install (NODE_PATH) in the cloud environment.',
      { cause: err },
    );
  }
}

/** Chromium flags so that WebGL works headless (software rendering via SwiftShader). */
export const WEBGL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
