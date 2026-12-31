import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// An unprefixed utility silently gets no styles, so catch it here.
it('prefixes every utility class', () => {
  const root = join(process.cwd(), 'src');
  const missing: string[] = [];
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(file) || /\.test\./.test(file)) continue;
    const source = readFileSync(join(root, file), 'utf8');
    for (const [, value] of source.matchAll(/\b\w*[cC]lassName=(?:\{?)["'`]([^"'`$]*)["'`]/g)) {
      for (const name of value.split(/\s+/).filter(Boolean)) {
        if (!/^(oui:|officina-)/.test(name)) missing.push(`${file}: ${name}`);
      }
    }
    // Class strings elsewhere: any literal that mixes prefixed and unprefixed names.
    for (const [, value] of source.matchAll(/["'`]([^"'`$\n]*\boui:[^"'`$\n]*)["'`]/g)) {
      for (const name of value.split(/\s+/).filter(Boolean)) {
        if (!/^(oui:|officina-)/.test(name)) missing.push(`${file}: ${name}`);
      }
    }
  }
  expect(missing).toEqual([]);
});
