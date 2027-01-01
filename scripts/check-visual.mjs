/**
 * Photographs the first demo of every stable component in Chrome, in the light
 * and dark themes and in right-to-left text, and overlays also while open, and
 * compares each picture with the one in visual-baseline/.
 *
 * The pictures must not depend on the machine, so the script brings its own fonts, turns the
 * system's font smoothing off, and uses the Chromium that belongs to our version of Playwright:
 * pnpm exec playwright-core install chromium
 *
 * Run: pnpm build:ui && pnpm build:docs && node scripts/check-visual.mjs
 *      [--update] [--url http://localhost:3000] [--only button,modal]
 *
 * After a change that is meant to look different, run it with --update, look at
 * the new pictures, and commit them. On a failure, visual-report/ has the new
 * picture and one with the differences marked.
 */
import { spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const { values } = parseArgs({
  options: {
    update: { type: 'boolean', default: false },
    url: { type: 'string' },
    only: { type: 'string' },
    port: { type: 'string', default: '3212' },
  },
});

const BASELINE = join(root, 'visual-baseline');
const REPORT = join(root, 'visual-report');
/**
 * How much a color channel may differ (of 255), and how many pixels may differ more than that. A
 * number of pixels, not a share: a wrong icon is just as wrong in a large picture.
 */
const TOLERANCE = 48;
const MAX_DIFFERENT = 40;

/**
 * The CSS of a font package with the files inside, under the first name our styles ask for. No
 * machine has a font called that, so what is installed makes no difference.
 */
function embedFont(pkg, family) {
  const dir = join(root, 'node_modules/@fontsource-variable', pkg);
  return readFileSync(join(dir, 'index.css'), 'utf8')
    .replace(/font-family:[^;]+;/g, `font-family: '${family}';`)
    .replace(
      /url\(\.\/([^)]+)\)/g,
      (_, file) => `url(data:font/woff2;base64,${readFileSync(join(dir, file), 'base64')})`,
    );
}
const FONTS = embedFont('inter', 'Geist') + embedFont('jetbrains-mono', 'SFMono-Regular');

/** Linux takes the smoothing and shaping of letters from fontconfig, whatever Chromium's flags say. */
function fontSettings() {
  const file = join(mkdtempSync(join(tmpdir(), 'officina-fonts-')), 'fonts.conf');
  const edits = [
    ['antialias', '<bool>true</bool>'],
    ['hinting', '<bool>false</bool>'],
    ['autohint', '<bool>false</bool>'],
    ['hintstyle', '<const>hintnone</const>'],
    ['rgba', '<const>none</const>'],
  ]
    .map(([name, value]) => `<edit name="${name}" mode="assign">${value}</edit>`)
    .join('');
  writeFileSync(
    file,
    `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <include ignore_missing="yes">${process.env.FONTCONFIG_FILE ?? '/etc/fonts/fonts.conf'}</include>
  <match target="pattern">${edits}</match>
  <match target="font">${edits}</match>
</fontconfig>`,
  );
  return file;
}

/** Components to photograph open too, and the key that opens them. */
const OPEN = {
  actionmenu: 'Enter',
  combobox: 'ArrowDown',
  commandpalette: 'Enter',
  confirmdialog: 'Enter',
  datepicker: 'Enter',
  daterangepicker: 'Enter',
  drawer: 'Enter',
  dropdown: 'Enter',
  menu: 'Enter',
  modal: 'Enter',
  multiselect: 'Enter',
  popover: 'Enter',
  timepicker: 'Enter',
  tooltip: 'Shift',
};

const contentDir = join(root, 'apps/docs/content/docs/components');
const slugs = readdirSync(contentDir)
  .filter((file) => /^status: stable$/m.test(readFileSync(join(contentDir, file), 'utf8')))
  .map((file) => file.replace(/\.mdx$/, ''))
  .filter((slug) => !values.only || values.only.split(',').includes(slug));

async function startDocs() {
  if (values.url) return { url: values.url, stop: () => {} };
  const url = `http://localhost:${values.port}`;
  const server = spawn(
    'pnpm',
    ['--filter', '@officina/docs', 'exec', 'next', 'start', '-p', values.port],
    { cwd: root, stdio: 'ignore', detached: true },
  );
  for (let waited = 0; waited < 60_000; waited += 500) {
    try {
      if ((await fetch(`${url}/docs`)).ok) break;
    } catch {
      // Not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return { url, stop: () => process.kill(-server.pid) };
}

/** The pictures of one component: [name, PNG]. */
async function photograph(browser, url, slug) {
  const context = await browser.newContext({
    viewport: { width: 900, height: 900 },
    reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    // Demos show today's date.
    await page.clock.setFixedTime(new Date('2026-05-12T10:00:00'));
    await page.goto(`${url}/docs/components/${slug}`, {
      waitUntil: 'networkidle',
      timeout: 60_000,
    });
    await page.waitForFunction(() => {
      const el = document.querySelector('.officina-ui.rounded-b-lg *');
      return Boolean(el && Object.keys(el).some((key) => key.startsWith('__reactProps')));
    });
    await page.addStyleTag({
      content:
        FONTS +
        '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }',
    });
    // Load every weight and alphabet now, or a picture could catch the font still on its way.
    await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));

    const preview = page.locator('.officina-ui.rounded-b-lg').first();
    const pictures = [];
    const shoot = async (name) => pictures.push([`${slug}-${name}`, await preview.screenshot()]);
    const theme = (name) => page.getByRole('button', { name, exact: true }).first().click();
    const direction = async (dir) => {
      await page.evaluate((value) => {
        document.documentElement.dir = value;
      }, dir);
    };

    await shoot('light');
    await theme('Dark');
    await shoot('dark');
    await theme('Light');
    await direction('rtl');
    await shoot('rtl');

    if (OPEN[slug]) {
      for (const dir of ['ltr', 'rtl']) {
        await direction(dir);
        // Only the demo and its overlay: the docs page around them changes for other reasons.
        await page.evaluate(() => {
          const demo = document.querySelector('.officina-ui.rounded-b-lg');
          for (let el = demo; el && el !== document.body; el = el.parentElement) {
            for (const other of el.parentElement?.children ?? []) {
              if (other !== el) other.style.visibility = 'hidden';
            }
          }
        });
        const trigger = preview
          .getByRole(slug === 'combobox' ? 'combobox' : 'button')
          // The second date picker has a date.
          .nth(slug === 'datepicker' ? 1 : 0);
        await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await trigger.focus();
        await page.keyboard.press(OPEN[slug]);
        await page.waitForTimeout(700);
        pictures.push([`${slug}-open-${dir}`, await page.screenshot()]);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
    }
    return pictures;
  } finally {
    await context.close();
  }
}

/** Compares two PNGs in the browser: the number of different pixels, and a picture of them. */
async function compare(page, before, after) {
  return page.evaluate(
    async ([a, b, tolerance]) => {
      const load = async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        return { canvas, context, data: context.getImageData(0, 0, image.width, image.height) };
      };
      const [one, two] = await Promise.all([load(a), load(b)]);
      const size = (picture) => `${picture.canvas.width}×${picture.canvas.height}`;
      if (size(one) !== size(two)) return { reason: `size ${size(one)} → ${size(two)}` };
      let different = 0;
      const { data } = two.data;
      for (let i = 0; i < data.length; i += 4) {
        const delta = Math.max(
          Math.abs(data[i] - one.data.data[i]),
          Math.abs(data[i + 1] - one.data.data[i + 1]),
          Math.abs(data[i + 2] - one.data.data[i + 2]),
        );
        if (delta > tolerance) {
          different++;
          data.set([255, 0, 200, 255], i);
        } else {
          data[i + 3] = 80;
        }
      }
      two.context.putImageData(two.data, 0, 0);
      return { different, marked: two.canvas.toDataURL().split(',')[1] };
    },
    [before.toString('base64'), after.toString('base64'), TOLERANCE],
  );
}

const { url, stop } = await startDocs();
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: 'chromium' }),
  env: { ...process.env, FONTCONFIG_FILE: fontSettings() },
  args: ['--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb'],
});
const failures = [];
const seen = new Set();
rmSync(REPORT, { recursive: true, force: true });
mkdirSync(values.update ? BASELINE : REPORT, { recursive: true });

async function check(comparer, name, picture) {
  seen.add(`${name}.png`);
  const file = join(BASELINE, `${name}.png`);
  let baseline = null;
  try {
    baseline = readFileSync(file);
  } catch {
    // A new picture.
  }
  const result = baseline ? await compare(comparer, baseline, picture) : { reason: 'new' };
  if (!result.reason && result.different <= MAX_DIFFERENT) return;
  // Pictures that are still right stay as they are, so an update only touches what changed.
  if (values.update) {
    writeFileSync(file, picture);
    return;
  }
  writeFileSync(join(REPORT, `${name}.png`), picture);
  if (result.marked) {
    writeFileSync(join(REPORT, `${name}.diff.png`), Buffer.from(result.marked, 'base64'));
  }
  failures.push(`${name}: ${result.reason ?? `${result.different} pixels are different`}`);
}

try {
  const queue = [...slugs];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const comparer = await browser.newPage();
      for (let slug = queue.shift(); slug; slug = queue.shift()) {
        try {
          for (const [name, picture] of await photograph(browser, url, slug)) {
            await check(comparer, name, picture);
          }
        } catch (error) {
          failures.push(`${slug}: ${String(error.message).split('\n')[0]}`);
        }
      }
    }),
  );
} finally {
  await browser.close();
  stop();
}

// Pictures of components that are gone, or no longer stable.
if (!values.only && existsSync(BASELINE)) {
  for (const file of readdirSync(BASELINE).filter((name) => !seen.has(name))) {
    if (values.update) rmSync(join(BASELINE, file));
    else failures.push(`${file}: in visual-baseline/, but no longer photographed`);
  }
}

console.log(`${seen.size} pictures of ${slugs.length} components.`);
if (failures.length > 0) {
  console.error(`Different from visual-baseline/:\n  ${failures.sort().join('\n  ')}`);
  console.error('See visual-report/. If the change is intended, run: pnpm check:visual --update');
  process.exit(1);
}
