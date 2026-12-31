/**
 * Finishes every emitted chunk of the package in the working directory, in two ways.
 *
 * 1. Marks top-level forwardRef(), cva() and similar calls as pure, so an app's
 *    bundler can drop the ones it does not use. Without that, importing Button
 *    also keeps IconButton and its tooltip.
 *
 * 2. Adds the "use client" directive, except to plain data such as the tokens. tsup's `banner` cannot do this:
 *    `treeshake: true` runs a rollup pass that drops module-level directives,
 *    which would leave the package unimportable from a React Server Component.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIRECTIVE = '"use client";';
const distDir = join(process.cwd(), 'dist');

const files = (await readdir(distDir, { recursive: true })).filter((f) => f.endsWith('.js'));
if (files.length === 0) {
  throw new Error(`No JS emitted in ${distDir} — did the tsup build run?`);
}

/** Plain data, which Server Components must be able to read. */
const SERVER_SAFE = new Set([join('entries', 'tokens.js')]);

const PURE_CALL = /^((?:var|const|let) \w+ = )(?=(?:forwardRef|createContext|lazy|cva)\()/gm;

await Promise.all(
  files.map(async (file) => {
    const path = join(distDir, file);
    const source = await readFile(path, 'utf8');
    const directive = SERVER_SAFE.has(file) ? '' : `${DIRECTIVE}\n`;
    await writeFile(path, `${directive}${source.replace(PURE_CALL, '$1/* @__PURE__ */ ')}`);
  }),
);

console.log(`[finalize] ${files.length} chunks`);
