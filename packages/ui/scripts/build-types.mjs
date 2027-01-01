/**
 * Emits dist/types for the package in the working directory with tsc, then makes
 * it usable outside this repo: path aliases become relative, and relative imports get the file extension that
 * `moduleResolution: nodenext` requires. Bundling the declarations instead runs
 * out of memory with one entry per component.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';

import { entries as uiEntries } from './entries.mjs';

const root = process.cwd();
const isUi = existsSync(join(root, 'src/internal.ts'));
// The other packages have one entry point.
const entries = isUi ? { ...uiEntries, internal: 'internal.ts' } : {};
const types = join(root, 'dist/types');

const ALIASES = [
  ['@stores/theme.store', 'shims/theme-store'],
  ['@primitives', 'components/primitives'],
  ['@lib', 'lib'],
  ['@hooks', 'hooks'],
  ['@', ''],
];

execFileSync('tsc', ['-p', 'tsconfig.build.json', '--outDir', types, '--rootDir', 'src'], {
  cwd: root,
  stdio: 'inherit',
});

/** Absolute path without extension, or null for a package import. */
function target(specifier, file) {
  if (specifier.startsWith('.')) return resolve(dirname(file), specifier);
  for (const [alias, path] of ALIASES) {
    if (specifier === alias) return join(types, path);
    if (specifier.startsWith(`${alias}/`)) return join(types, path, specifier.slice(alias.length));
  }
  return null;
}

function rewrite(specifier, file) {
  const path = target(specifier, file);
  if (!path) return specifier;
  const found = [`${path}.d.ts`, join(path, 'index.d.ts')].find(existsSync);
  if (!found) throw new Error(`Cannot resolve ${specifier} from ${file}`);
  const result = relative(dirname(file), found).replace(/\.d\.ts$/, '.js');
  return result.startsWith('.') ? result : `./${result}`;
}

const files = (await readdir(types, { recursive: true })).filter((f) => f.endsWith('.d.ts'));
await Promise.all(
  files.map(async (name) => {
    const file = join(types, name);
    const source = await readFile(file, 'utf8');
    await writeFile(
      file,
      source
        // Stylesheets are not shipped as modules and have no types.
        .replace(/^import '[^']+\.css';\n/gm, '')
        .replace(
          /(\bfrom |\bimport\(|^import )(['"])([^'"]+)\2/gm,
          (_, before, quote, specifier) => `${before}${quote}${rewrite(specifier, file)}${quote}`,
        ),
    );
  }),
);

const stub = (path, up) => `export * from '${up}types/${path.replace(/\.tsx?$/, '.js')}';\n`;
await writeFile(join(root, 'dist/index.d.ts'), stub(isUi ? 'index.tsx' : 'index.ts', './'));
await Promise.all(
  Object.entries(entries).map(([name, path]) => {
    // An entry that nothing in tsconfig.build.json reaches gets no declarations.
    if (!existsSync(join(types, path.replace(/\.tsx?$/, '.d.ts'))))
      throw new Error(`No types for @officina/ui/${name}: include ${path} in tsconfig.build.json`);
    // messages/de is one folder deeper.
    const up = '../'.repeat(name.split('/').length);
    return writeFile(join(root, `dist/entries/${name}.d.ts`), stub(path, up));
  }),
);
console.log(`[types] ${files.length} files, ${Object.keys(entries).length + 1} entry points`);
