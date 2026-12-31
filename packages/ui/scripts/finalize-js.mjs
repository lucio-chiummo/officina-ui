/**
 * Finishes every emitted chunk in two ways.
 *
 * 1. Marks top-level forwardRef(), cva() and similar calls as pure, so an app's
 *    bundler can drop the ones it does not use. Without that, importing Button
 *    also keeps IconButton and its tooltip.
 *
 * 2. Adds the "use client" directive. tsup's `banner` cannot do this:
 *    `treeshake: true` runs a rollup pass that drops module-level directives,
 *    which would leave the package unimportable from a React Server Component.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIRECTIVE = '"use client";';
const distDir = fileURLToPath(new URL('../dist', import.meta.url));

const files = (await readdir(distDir, { recursive: true })).filter((f) => f.endsWith('.js'));
if (files.length === 0) {
  throw new Error(`No JS emitted in ${distDir} — did the tsup build run?`);
}

const PURE_CALL = /^((?:var|const|let) \w+ = )(?=(?:forwardRef|createContext|lazy|cva)\()/gm;

await Promise.all(
  files.map(async (file) => {
    const path = join(distDir, file);
    const source = await readFile(path, 'utf8');
    await writeFile(path, `${DIRECTIVE}\n${source.replace(PURE_CALL, '$1/* @__PURE__ */ ')}`);
  }),
);

console.log(`[finalize] ${files.length} chunks`);
