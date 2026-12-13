import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves the site under /<repo-name>/ (case-sensitive).
const REPO_NAME = 'Yamanote';

/** Commit on CI (GitHub Actions sets GITHUB_SHA), otherwise the build time. */
const BUILD_ID = process.env.GITHUB_SHA?.slice(0, 12) ?? `local-${Date.now().toString(36)}`;

/** Writes version.json next to index.html; the app compares it with its own BUILD_ID. */
function versionFile(): Plugin {
  return {
    name: 'yamanote-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID }) });
    },
  };
}

export default defineConfig({
  base: `/${REPO_NAME}/`,
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [versionFile()],
  build: {
    target: 'es2022',
    // three.js alone is ~700 kB minified; one chunk is fine for now.
    chunkSizeWarningLimit: 1500,
  },
  test: {
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
  },
});
