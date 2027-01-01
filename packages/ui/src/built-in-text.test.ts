import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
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

/** Attributes and calls whose strings are never read out or shown. */
const CODE_ATTRIBUTES =
  /^(id|aria-labelledby|className|class|style|rel|d|transform|transformOrigin|points|viewBox)$|ClassName$/;
const CODE_CALLS =
  /^(cn|cva|querySelector|querySelectorAll|closest|matchMedia|Error|TypeError|RangeError|warn|error|format|failedCallMessage)$/;

/** Words the patterns above miss: lower case, in a template, split by values, or passed to a function. */
function looseText(file: string, source: string): { at: number; text: string }[] {
  const found: { at: number; text: string }[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return;
    if (ts.isJsxAttribute(node) && CODE_ATTRIBUTES.test(node.name.getText())) return;
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const callee = node.expression;
      const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : callee.getText();
      if (CODE_CALLS.test(name)) return;
    }
    const add = (text: string) => found.push({ at: node.getStart(), text: text.trim() });
    // A word between tags, or the "d" in {days}d. Not the lone letters on the buttons of `Editor`.
    if (ts.isJsxText(node)) {
      const nextToValue = (node.parent as ts.JsxElement).children.some(ts.isJsxExpression);
      if ((nextToValue ? /[A-Za-z]/ : /[A-Za-z]{2}/).test(node.text)) add(node.text);
    }
    // `${minutes}m ago`, `Type at least ${count} characters`
    if (ts.isTemplateExpression(node)) {
      const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
      const text = parts.join('…');
      if (
        parts.some((part) => /(^|\s)[A-Za-z]{2,}$|[A-Za-z]{2,}\s|\s[A-Za-z]{2,}$/.test(part)) &&
        isProse(text)
      )
        add(text);
    }
    // 'Save view as', 'just now', 'Please wait…'
    if (
      ts.isStringLiteralLike(node) &&
      isProse(node.text) &&
      (/^[A-Za-z]+(?: [A-Za-z]+)+[.!?…]*$/.test(node.text) ||
        /^[A-Z][a-z]+(?:\.\.\.|…|!)$/.test(node.text))
    )
      add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return found;
}

/** Not a CSS value, a path, a selector, or a position such as "bottom start". */
const isProse = (text: string) =>
  !/[:;()[\]{}/#=%<>|]|oui|px\b|--|^(top|right|bottom|left)\b/.test(text);

// Put the text in src/lib/i18n/messages.ts and read it with useMessages.
it('keeps every piece of built-in text translatable', () => {
  const root = join(process.cwd(), '..');
  const found: string[] = [];
  for (const file of globSync('*/src/**/*.tsx', { cwd: root })) {
    if (/\.test\.|\/test\//.test(file)) continue;
    // Descriptions for the agent, never on screen.
    const forAgents = file.endsWith('A2UIRenderer/catalog.tsx');
    const source = readFileSync(join(root, file), 'utf8');
    for (const pattern of PATTERNS) {
      for (const match of source.matchAll(pattern)) {
        const text = match.slice(1).find(Boolean);
        const line = source.slice(0, match.index).split('\n').length;
        found.push(`${file}:${line} ${text}`);
      }
    }
    for (const { at, text } of forAgents ? [] : looseText(file, source)) {
      // The value in JSON.
      if (text === 'null') continue;
      // The name of a text in the lightbox library, which gets its translation there.
      if (text === 'Photo gallery' && file.endsWith('Lightbox/Lightbox.tsx')) continue;
      found.push(`${file}:${source.slice(0, at).split('\n').length} ${text}`);
    }
  }
  expect(found).toEqual([]);
});
