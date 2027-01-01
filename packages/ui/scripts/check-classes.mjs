/**
 * Fails when a component in any package uses an `oui:` class that dist/styles.css
 * has no rule for: a typo, or the prefix on another library's class.
 */
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const css = readFileSync(`${root}dist/styles.css`, 'utf8');

const defined = new Set();
for (const [, name] of css.matchAll(/\.((?:\\[0-9a-f]{1,6} ?|\\.|[\w-])+)/gi)) {
  defined.add(
    name.replace(/\\([0-9a-f]{1,6}) ?|\\(.)/gi, (_, hex, char) =>
      hex ? String.fromCodePoint(Number.parseInt(hex, 16)) : char,
    ),
  );
}

const missing = new Set();
const packages = fileURLToPath(new URL('../..', import.meta.url));
for (const file of globSync('*/src/**/*.{ts,tsx}', { cwd: packages })) {
  if (/\.test\./.test(file)) continue;
  const source = readFileSync(`${packages}${file}`, 'utf8');
  for (const [name] of source.matchAll(/(?<=["'`\s])oui:[^\s"'`]+/g)) {
    // Markers for group-* and peer-* variants have no rule of their own.
    if (/^oui:(group|peer)(\/|$)/.test(name)) continue;
    if (!defined.has(name)) missing.add(`${file}: ${name}`);
  }
}

// Apps wrap Officina in `not-prose` to keep their own text styles out. Ours must not react to it.
if (css.includes('not-prose')) {
  console.error('The typography plugin has its default class name again: see styles.css.');
  process.exit(1);
}

if (missing.size > 0) {
  console.error(`No styles for:\n${[...missing].join('\n')}`);
  process.exit(1);
}
console.log('[classes] every oui: class has a rule');
