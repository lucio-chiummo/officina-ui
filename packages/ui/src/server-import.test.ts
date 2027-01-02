import { execFileSync } from 'node:child_process';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

const packages = resolve(process.cwd(), '..');

it('no component imports CSS, which Node cannot load when it renders on the server', () => {
  const files = globSync('*/src/**/*.{ts,tsx}', { cwd: packages }).filter(
    (file) => !file.includes('.test.') && !file.startsWith('mcp/'),
  );
  expect(files.length).toBeGreaterThan(200);
  expect(
    files.filter((file) =>
      /^import [^;]*\.css['"]/m.test(readFileSync(resolve(packages, file), 'utf8')),
    ),
  ).toEqual([]);
});

it('ships the styles of the libraries inside the components', () => {
  const css = readFileSync(resolve(packages, 'ui/dist/styles.css'), 'utf8');
  const selectors = [
    '.rdp-day',
    '.react-international-phone-country-selector',
    '.driver-popover',
    '.ReactCrop',
    '.yarl__container',
    '.rbc-calendar',
    '.rbc-addons-dnd',
    '[data-input-otp]',
  ];
  expect(selectors.filter((selector) => !css.includes(selector))).toEqual([]);
});

it('every entry of every built package loads in plain Node', () => {
  const entries = globSync('*/dist/{index.js,entries/**/*.js}', { cwd: packages })
    .filter((file) => !file.startsWith('mcp/'))
    .map((file) => resolve(packages, file));
  expect(entries.length).toBeGreaterThan(150);
  expect(entries.every(existsSync)).toBe(true);
  const script = `
    const failed = [];
    for (const entry of ${JSON.stringify(entries)})
      await import(entry).catch((error) => failed.push(entry + ': ' + error.message));
    console.log(JSON.stringify(failed));
    process.exit();`;
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
  });
  expect(JSON.parse(output)).toEqual([]);
}, 60_000);
