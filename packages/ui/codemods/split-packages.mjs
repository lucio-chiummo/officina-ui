#!/usr/bin/env node
/**
 * Rewrites imports for 0.4, where charts, data grids, editors, schedulers and
 * media moved out of @officina/ui into their own packages.
 *
 * Run: npx @officina/ui@latest <folder or file>...   (--dry only lists the files)
 */
import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const moved = createRequire(import.meta.url)('./split-packages.json');

/** Exported name → the package it moved to. */
const packageOf = new Map(
  Object.entries(moved).flatMap(([pkg, names]) => names.map((name) => [name, `@officina/${pkg}`])),
);

/** Entry points of 0.3 that moved, such as @officina/ui/data-table. */
const ENTRIES = {
  '@officina/ui/calendar': '@officina/scheduler',
  '@officina/ui/chart': '@officina/charts',
  '@officina/ui/code-editor': '@officina/editor',
  '@officina/ui/data-grid': '@officina/data-grid',
  '@officina/ui/data-table': '@officina/data-grid',
  '@officina/ui/editor': '@officina/editor',
  '@officina/ui/filters': '@officina/data-grid',
  '@officina/ui/image-cropper': '@officina/media',
  '@officina/ui/lightbox': '@officina/media',
  '@officina/ui/player': '@officina/media',
  '@officina/ui/scheduler': '@officina/scheduler',
};

const NAMED = /\b(import|export)(\s+type)?\s*\{([^{}]*)\}\s*from\s*(['"])@officina\/ui\4(;?)/g;
// Anything else that takes a module name: import(), require(), vi.mock(), `from`.
const ENTRY = /(['"])(@officina\/ui\/[a-z-]+)\1/g;
const WHOLE =
  /\b(?:import|export)\s+(?:type\s+)?\*[^'"]*from\s*['"]@officina\/ui['"]|\b(?:import|require|mock)\(\s*['"]@officina\/ui['"]/;

/** Returns the new source, the packages it needs, and whether a person must look at it. */
export function transform(source) {
  const packages = new Set();
  const code = source
    .replace(NAMED, (statement, keyword, type = '', list, quote, semicolon) => {
      const groups = new Map([['@officina/ui', []]]);
      const specifiers = list
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      for (const specifier of specifiers) {
        // Comments may sit before a name: keep them, but do not read them as part of it.
        const name = specifier
          .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
          .trim()
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)[0];
        const pkg = packageOf.get(name) ?? '@officina/ui';
        groups.set(pkg, [...(groups.get(pkg) ?? []), specifier]);
      }
      if (groups.size === 1) return statement;
      return [...groups]
        .filter(([, names]) => names.length > 0)
        .map(([pkg, names]) => {
          if (pkg !== '@officina/ui') packages.add(pkg);
          // A line comment would swallow the rest of a one-line import.
          const multiline = names.some((name) => name.includes('//'));
          const body = multiline ? `\n  ${names.join(',\n  ')},\n` : ` ${names.join(', ')} `;
          return `${keyword}${type} {${body}} from ${quote}${pkg}${quote}${semicolon}`;
        })
        .join('\n');
    })
    .replace(ENTRY, (match, quote, entry) => {
      if (!Object.hasOwn(ENTRIES, entry)) return match;
      packages.add(ENTRIES[entry]);
      return `${quote}${ENTRIES[entry]}${quote}`;
    });
  return { code, packages, review: WHOLE.test(source) };
}

const SKIP = new Set(['node_modules', 'dist', 'build', 'coverage']);

function* sourceFiles(path) {
  if (statSync(path).isFile()) {
    yield path;
    return;
  }
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
    const child = join(path, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(child);
    else if (entry.isFile() && /\.([cm]?[jt]sx?|mdx?)$/.test(entry.name)) yield child;
  }
}

function main(args) {
  const dry = args.includes('--dry');
  const paths = args.filter((arg) => !arg.startsWith('--'));
  const missing = paths.filter((path) => !existsSync(path));
  if (paths.length === 0 || missing.length > 0) {
    console.error(
      missing.length > 0
        ? `Not found: ${missing.join(', ')}`
        : 'Usage: npx @officina/ui@latest <folder or file>... [--dry]',
    );
    process.exit(1);
  }
  const packages = new Set();
  const review = [];
  let changed = 0;
  for (const file of paths.flatMap((path) => [...sourceFiles(path)])) {
    const source = readFileSync(file, 'utf8');
    const result = transform(source);
    if (result.review) review.push(file);
    if (result.code === source) continue;
    changed += 1;
    result.packages.forEach((name) => packages.add(name));
    if (!dry) writeFileSync(file, result.code);
    console.log(file);
  }
  console.log(`${dry ? 'Would change' : 'Changed'} ${changed} files.`);
  if (packages.size > 0) console.log(`Install: ${[...packages].sort().join(' ')}`);
  if (review.length > 0) {
    console.log(`Check by hand, because these load all of @officina/ui:\n${review.join('\n')}`);
  }
}

// npm runs this through a symlink.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
