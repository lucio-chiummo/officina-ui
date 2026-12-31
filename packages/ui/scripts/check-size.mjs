/**
 * Fails when an entry point gets heavier than its budget: the gzipped
 * JavaScript an app downloads up front for it, not counting React.
 *
 * Run: pnpm build:ui && pnpm check:size
 */
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { build } from 'vite';

/** [entry, export, budget in kB]. Raise a budget only for a reason worth writing in the PR. */
const BUDGETS = [
  ['button', 'Button', 9],
  ['card', 'Card', 8],
  ['form', 'Input', 8],
  ['modal', 'Modal', 10.5],
  ['tabs', 'Tabs', 20],
  ['data-table', 'DataTable', 95],
  ['chart', 'LineChart', 290],
];

const dist = fileURLToPath(new URL('../dist/entries/', import.meta.url));

async function measure(entry, name) {
  const { output } = await build({
    configFile: false,
    plugins: [
      {
        name: 'one-component',
        resolveId: (id) => (id === 'virtual:entry' ? id : null),
        load: (id) =>
          id === 'virtual:entry'
            ? `export { ${name} } from ${JSON.stringify(`${dist}${entry}.js`)};`
            : null,
      },
    ],
    logLevel: 'error',
    build: {
      write: false,
      minify: 'esbuild',
      rollupOptions: {
        input: 'virtual:entry',
        external: [/^react(-dom)?($|\/)/],
        preserveEntrySignatures: 'strict',
        onwarn: () => {},
      },
    },
  });
  // Follow static imports only: lazy chunks are not part of the upfront cost.
  const chunks = new Map(output.filter((o) => o.type === 'chunk').map((o) => [o.fileName, o]));
  const seen = new Set();
  const visit = (name) => {
    const chunk = chunks.get(name);
    if (!chunk || seen.has(name)) return;
    seen.add(name);
    chunk.imports.forEach(visit);
  };
  visit([...chunks.values()].find((chunk) => chunk.isEntry).fileName);
  const code = [...seen].map((name) => chunks.get(name).code).join('');
  return gzipSync(code).length / 1000;
}

let failed = false;
for (const [entry, name, budget] of BUDGETS) {
  const size = await measure(entry, name);
  if (size > budget) failed = true;
  console.log(`${size > budget ? '✗' : '✓'} ${name}: ${size.toFixed(1)} kB of ${budget} kB`);
}
process.exit(failed ? 1 : 0);
