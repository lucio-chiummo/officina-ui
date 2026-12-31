import { fileURLToPath } from 'node:url';

import { defineConfig } from 'tsup';

import { entries } from './scripts/entries.mjs';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Path aliases used inside the primitive source. The theme store is a
// DOM-driven shim so the library carries no app-state dependency.
const alias: Record<string, string> = {
  '@stores/theme.store': r('src/shims/theme-store.ts'),
  '@primitives': r('src/components/primitives'),
  '@lib': r('src/lib'),
  '@hooks': r('src/hooks'),
  '@': r('src'),
};

export default defineConfig({
  entry: {
    index: 'src/index.tsx',
    ...Object.fromEntries(
      Object.entries(entries).map(([name, path]) => [`entries/${name}`, `src/${path}`]),
    ),
  },
  format: ['esm'],
  target: 'es2022',
  tsconfig: 'tsconfig.build.json',
  // Types come from scripts/build-types.mjs.
  dts: false,
  clean: true,
  treeshake: true,
  // echarts + echarts-for-react ship CJS internals; keep them external so the
  // consumer's bundler resolves them directly (avoids __require shims).
  external: [/^echarts(\/|$)/, /^echarts-for-react(\/|$)/],
  // scripts/finalize-js.mjs adds "use client" afterwards; a banner here
  // would be stripped by the treeshake pass.
  esbuildOptions(options) {
    options.alias = alias;
    // Dependency CSS imports stay external for the consumer's bundler.
    options.loader = { ...options.loader, '.css': 'empty' };
  },
});
