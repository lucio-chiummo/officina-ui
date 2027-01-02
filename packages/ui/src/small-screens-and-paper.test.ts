import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const source = __dirname;

it('sets text sizes in rem, so that they follow the text size of the browser', () => {
  const inPixels = readdirSync(source, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx') && !file.includes('.test.'))
    // Form controls, which are changed on their own.
    .filter((file) => !/AIPrompt|Combobox/.test(file))
    .filter((file) => /oui:text-\[[\d.]+px\]/.test(readFileSync(join(source, file), 'utf8')));
  expect(inPixels).toEqual([]);
});

it('prints dialogs and bars in their place, and the colors that carry a value', () => {
  const css = readFileSync(join(source, 'preferences.css'), 'utf8');
  const print = css.slice(css.indexOf('@media print'));
  expect(css).toContain('@media print');
  expect(print).toMatch(/:where\(\.oui\\:fixed\) \{\s+position: relative;/);
  expect(print).toContain('max-height: none !important');
  expect(print).toMatch(/\[role='progressbar'\][^{]+\{\s+print-color-adjust: exact;/);
});
