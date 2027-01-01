import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

/** English written into a component, which OfficinaProvider cannot translate. */
const PATTERNS = [
  // aria-label="Close", placeholder="Search", title="Custom color"
  /\b(?:aria-label|ariaLabel|placeholder|title|alt)=["']([A-Z][^"'{}]*)["']/g,
  // aria-label={'Close'}
  /aria-label=\{["'`]([A-Z][^"'`{}]*)["'`]\}/g,
  // label = 'Search', emptyMessage = 'No results'
  /\b\w*(?:[lL]abel|[tT]ext|[pP]laceholder|[tT]itle|[mM]essage|empty\w*)\s*=\s*['"]([A-Z][^'"]*)['"]/g,
  // <span>Before</span>
  />\s*([A-Z][a-z]+(?: [a-z]+)*\.?)\s*<\//g,
  // Type <code>…</code> to confirm
  /^\s+([A-Z][a-z]+) <[a-z]/gm,
  // A line of text on its own inside an element
  /^\s+([A-Z][a-z]+(?: [a-z]+)+\.?)\s*$/gm,
  // Page {page} of {total}
  /^\s+([A-Z][a-z]+(?: [a-z]+)*) \{/gm,
  // label ?? 'Options'
  /\?\?\s*'([A-Z][^']+)'/g,
  // <Spinner /> Loading…
  /\/>\s*([A-Z][a-z]+(?: [a-z]+)*…?)\s*$/gm,
  // open ? 'Collapse' : 'Expand'
  /\?\s*'([A-Z][a-z]+(?: [a-z]+)*)'\s*:|:\s*'([A-Z][a-z]+(?: [a-z]+)*)'\}/g,
];

// Put the text in src/lib/i18n/messages.ts and read it with useMessages.
it('keeps every piece of built-in text translatable', () => {
  const root = join(process.cwd(), '..');
  const found: string[] = [];
  for (const file of globSync('*/src/**/*.tsx', { cwd: root })) {
    if (/\.test\.|\/test\//.test(file)) continue;
    const source = readFileSync(join(root, file), 'utf8');
    for (const pattern of PATTERNS) {
      for (const match of source.matchAll(pattern)) {
        const text = match.slice(1).find(Boolean);
        const line = source.slice(0, match.index).split('\n').length;
        found.push(`${file}:${line} ${text}`);
      }
    }
  }
  expect(found).toEqual([]);
});
