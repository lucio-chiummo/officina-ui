import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/**
 * Tests of the packages that extend @officina/ui. They run against its built
 * output, as in an app, so build it first.
 */
export default defineConfig({
  plugins: [react()],
  // The setup file sits outside the package being tested.
  server: { fs: { allow: [fileURLToPath(new URL('../../..', import.meta.url))] } },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: [fileURLToPath(new URL('../src/test/setup.ts', import.meta.url))],
    css: true,
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 15_000,
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});
