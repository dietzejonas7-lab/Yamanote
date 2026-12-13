import { defineConfig } from 'vitest/config';

// GitHub Pages serves the site under /<repo-name>/ (case-sensitive).
const REPO_NAME = 'Yamanote';

export default defineConfig({
  base: `/${REPO_NAME}/`,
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
