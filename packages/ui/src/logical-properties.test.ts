import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

/** Utilities tied to left and right, which stay put in right-to-left text. */
const PHYSICAL =
  /^-?(ml|mr|pl|pr|left|right|scroll-ml|scroll-mr|scroll-pl|scroll-pr)-|^(border|rounded)-(l|r|tl|tr|bl|br)(-|$)|^(text|float)-(left|right)$/;

/** Physical on purpose: centring with a translate is the same in both directions. */
const ALLOWED = new Set(['left-1/2', 'right-1/2', '-left-1/2', '-right-1/2']);

// Use start/end instead, such as ms-2, ps-3, start-0, border-s, rounded-e, text-start.
it('uses direction-aware utilities, so components work in right-to-left languages', () => {
  const root = join(process.cwd(), '..');
  const physical: string[] = [];
  for (const file of globSync('*/src/**/*.{ts,tsx}', { cwd: root })) {
    if (/\.test\./.test(file)) continue;
    const source = readFileSync(join(root, file), 'utf8');
    for (const [token] of source.matchAll(/oui:[^\s'"`{}]+/g)) {
      // The utility is what follows the last variant, outside brackets.
      const utility =
        token
          .replace(/\[[^\]]*\]/g, '[]')
          .split(':')
          .at(-1) ?? '';
      if (PHYSICAL.test(utility) && !ALLOWED.has(utility)) physical.push(`${file}: ${token}`);
    }
  }
  expect(physical).toEqual([]);
});
