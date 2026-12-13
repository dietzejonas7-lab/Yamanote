/**
 * Loads a newer deployment automatically. GitHub Pages lets browsers cache
 * index.html for up to 10 minutes, so after a merge the phone would keep the
 * old version. The app asks for version.json (never cached) at start and when
 * it comes back to the foreground, and opens the page again with ?v=<build>,
 * a URL no cache has seen yet.
 */

const ATTEMPT_KEY = 'yamanote.update.attempt';

export function parseBuild(json: unknown): string | undefined {
  if (typeof json !== 'object' || json === null) return undefined;
  const build = (json as { build?: unknown }).build;
  return typeof build === 'string' && build !== '' ? build : undefined;
}

/**
 * True when the deployed build differs from ours and we have not already
 * tried to load exactly that build in this tab (no reload loops).
 */
export function shouldUpdate(current: string, remote: string | undefined, attempted: string | null): boolean {
  return remote !== undefined && remote !== current && remote !== attempted;
}

/** Same page and parameters, with v=<build> to get past cached copies. */
export function updateUrl(href: string, build: string): string {
  const url = new URL(href);
  url.searchParams.set('v', build);
  return url.toString();
}

async function check(): Promise<void> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const remote = parseBuild(await res.json());
    if (!shouldUpdate(__BUILD_ID__, remote, sessionStorage.getItem(ATTEMPT_KEY))) return;
    sessionStorage.setItem(ATTEMPT_KEY, remote!);
    window.location.replace(updateUrl(window.location.href, remote!));
  } catch {
    // offline or storage blocked: keep running the version we have
  }
}

/** Checks now and whenever the page becomes visible again. Off in dev and screenshot mode. */
export function startAutoUpdate(enabled: boolean): void {
  if (!enabled || import.meta.env.DEV) return;
  void check();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
}
