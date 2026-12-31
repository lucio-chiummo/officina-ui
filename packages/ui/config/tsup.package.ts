import { defineConfig } from 'tsup';

/** Build of the packages that extend @officina/ui. Each one has a single entry point. */
export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm'],
  target: 'es2022',
  // Types come from scripts/build-types.mjs.
  dts: false,
  clean: true,
  treeshake: true,
  // Stay external, so the app's bundler handles their CommonJS internals.
  external: [/^echarts(\/|$)/, /^echarts-for-react(\/|$)/],
});
