/**
 * Contrast themes (Windows high contrast, `forced-colors: active`) drop shadows and replace
 * background colors, so a focus ring or a selected state that is made of those disappears. This
 * check opens the docs demos of every stable and beta component in such a theme, a light and a dark one,
 * and fails when
 *   - an element that Tab reaches, in the demo or in its popup, looks the same with focus, or
 *   - a selected, checked, current or active state looks the same as its opposite.
 *
 * Run: pnpm build:ui && pnpm build:docs && node scripts/check-forced-colors.mjs
 *      [--url http://localhost:3000] [--only button,modal]
 * Set CHROMIUM_PATH to use a specific browser instead of installed Chrome.
 */
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    only: { type: 'string' },
    port: { type: 'string', default: '3213' },
  },
});

const contentDir = join(root, 'apps/docs/content/docs/components');
const slugs = readdirSync(contentDir)
  .filter((file) => {
    const page = readFileSync(join(contentDir, file), 'utf8');
    return /^status: (stable|beta)$/m.test(page) && page.includes('<Demo');
  })
  .map((file) => file.replace(/\.mdx$/, ''))
  .filter((slug) => !values.only || values.only.split(',').includes(slug));

/** So many pixels must change, by a contrast of at least 3:1, for a person to see it. */
const VISIBLE_PIXELS = 20;
/** More Tab stops than any demo or popup has. */
const MAX_STOPS = 60;

const demo = (page) => page.locator('.officina-ui.rounded-b-lg').first();
const button = (page, name) => demo(page).getByRole('button', { name, exact: true }).first();

/** Popups whose own Tab stops need focus that shows, and how to open them. */
const POPUPS = {
  confirmdialog: (page) => button(page, 'Delete item'),
  datepicker: (page) => demo(page).getByRole('button').nth(1),
  daterangepicker: (page) => demo(page).getByRole('button').first(),
  drawer: (page) => button(page, 'Open drawer'),
  modal: (page) => button(page, 'Open modal'),
  multiselect: (page) => demo(page).getByRole('button').first(),
  timepicker: (page) => demo(page).getByRole('button').first(),
};

/** States that a click changes: what to click, which must then look different. */
const CLICKED = {
  checkbox: (page) => demo(page).getByRole('checkbox').first(),
  checkboxgroup: (page) => demo(page).getByRole('checkbox').first(),
  switch: (page) => demo(page).getByRole('switch').first(),
  radiogroup: (page) => demo(page).getByRole('radio', { checked: false }).first(),
};

/** States that show in the background: one element with the state, and one without. */
const FILLED = {
  tabs: (page) => [
    demo(page).getByRole('tab', { selected: true }).first(),
    demo(page).getByRole('tab', { selected: false }).first(),
  ],
  pagination: (page) => [
    demo(page).locator('button[aria-current="page"]').first(),
    button(page, '3'),
  ],
  togglegroup: (page) => [
    demo(page).getByRole('radio', { checked: true }).first(),
    demo(page).getByRole('radio', { checked: false }).first(),
  ],
  list: (page) => [
    demo(page).locator('button[aria-current="true"]').first(),
    demo(page).locator('button:not([aria-current])').first(),
  ],
  stepper: (page) => [
    demo(page).locator('button[aria-current="step"]').first(),
    demo(page).locator('button:not([aria-current])').last(),
  ],
  datepicker: async (page) => {
    await POPUPS.datepicker(page).click();
    const day = (selected) => page.locator(`td${selected} button`).first();
    await day('[aria-selected="true"]').waitFor();
    return [day('[aria-selected="true"]'), day(':not([aria-selected="true"])')];
  },
  combobox: async (page) => {
    const field = ARROWS.combobox(page);
    await field.click();
    await page.getByRole('option').first().click();
    await field.click();
    return [
      page.getByRole('option', { selected: true }).first(),
      page.getByRole('option', { selected: false }).first(),
    ];
  },
  multiselect: async (page) => {
    await POPUPS.multiselect(page).click();
    await page.getByRole('option').first().click();
    return [
      page.getByRole('option', { selected: true }).first(),
      page.getByRole('option', { selected: false }).last(),
    ];
  },
};

/** Lists where arrow keys move an active item while focus stays elsewhere. */
const ARROWS = {
  actionmenu: (page) => demo(page).getByRole('button').first(),
  combobox: (page) => demo(page).getByRole('combobox').first(),
  commandpalette: (page) => button(page, 'Open command palette'),
  dropdown: (page) => button(page, 'Actions'),
  menu: (page) => button(page, 'Open menu'),
  multiselect: POPUPS.multiselect,
};

/** Starts the built docs site unless --url points at one. */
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

/** Compares two pictures: the pixels that differ by 3:1, and the contrast of their main colors. */
function compare(page, one, two) {
  return page.evaluate(
    async (pictures) => {
      const luminance = (r, g, b) => {
        const [x, y, z] = [r, g, b].map((v) =>
          v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
        );
        return 0.2126 * x + 0.7152 * y + 0.0722 * z;
      };
      const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const [a, b] = await Promise.all(
        pictures.map(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext('2d');
          context.drawImage(image, 0, 0);
          const pixels = context.getImageData(0, 0, image.width, image.height).data;
          const luminances = [];
          const counts = new Map();
          for (let i = 0; i < pixels.length; i += 4) {
            const value = luminance(pixels[i], pixels[i + 1], pixels[i + 2]);
            luminances.push(value);
            counts.set(value, (counts.get(value) ?? 0) + 1);
          }
          return { luminances, main: [...counts].sort((x, y) => y[1] - x[1])[0][0] };
        }),
      );
      return {
        pixels: a.luminances.filter((value, i) => contrast(value, b.luminances[i] ?? value) >= 3)
          .length,
        main: contrast(a.main, b.main),
      };
    },
    [one.toString('base64'), two.toString('base64')],
  );
}

/**
 * Moves through the demo, or the open popup, with Tab and compares each element with and without
 * its outline. That is how focus shows in a contrast theme: src/preferences.css draws it.
 */
async function checkFocus(page, where, fail) {
  const seen = new Set();
  for (let stop = 0; stop < MAX_STOPS; stop++) {
    // A popup opens with focus in it. Backwards from there, as a calendar has its days last.
    if (where === 'demo') await page.keyboard.press('Tab');
    else if (stop > 0) await page.keyboard.press('Shift+Tab');
    await page.waitForTimeout(50);
    const element = await page.evaluateHandle(() => document.activeElement);
    const info = await element.evaluate((el, inPopup) => {
      const area = inPopup
        ? el.closest('[role="dialog"], [role="alertdialog"], [role="listbox"]')
        : el.closest('.officina-ui.rounded-b-lg');
      // The list of MultiSelect opens in the demo itself.
      if (!area && !(inPopup && el.closest('.officina-ui.rounded-b-lg'))) return null;
      // A dialog can have focus itself, before anything in it does.
      if (el.matches('[role="dialog"], [role="alertdialog"]')) return { isDialog: true };
      el.dataset.stop ??= String(Math.random());
      const { x, y, width, height } = el.getBoundingClientRect();
      const label = el.getAttribute('aria-label') ?? el.textContent ?? '';
      return {
        id: el.dataset.stop,
        name: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} "${label.trim().slice(0, 30)}"`,
        box: { x: x - 6, y: y - 6, width: width + 12, height: height + 12 },
      };
    }, where === 'popup');
    if (info?.isDialog) continue;
    if (!info || seen.has(info.id)) break;
    seen.add(info.id);
    const clip = {
      x: Math.max(0, info.box.x),
      y: Math.max(0, info.box.y),
      width: info.box.width,
      height: info.box.height,
    };
    const withFocus = await page.screenshot({ clip });
    // Not blur(): a popup would close and change the picture.
    await element.evaluate((el) => {
      el.dataset.style = el.getAttribute('style') ?? '';
      el.style.setProperty('outline', 'none', 'important');
    });
    const without = await page.screenshot({ clip });
    await element.evaluate((el) => {
      if (el.dataset.style) el.setAttribute('style', el.dataset.style);
      else el.removeAttribute('style');
      delete el.dataset.style;
    });
    let { pixels } = await compare(page, withFocus, without);
    // Some parts show focus in another way, such as an outline around the cell of a PinInput.
    if (pixels < VISIBLE_PIXELS && where === 'demo') {
      await element.evaluate((el) => el.blur());
      await page.waitForTimeout(50);
      ({ pixels } = await compare(page, withFocus, await page.screenshot({ clip })));
      await element.evaluate((el) => el.focus({ preventScroll: true }));
    }
    if (pixels < VISIBLE_PIXELS) fail(`focus on ${info.name} in the ${where} does not show`);
  }
  return seen.size;
}

const { url, stop } = await startDocs();
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' },
);
const failures = [];
let checks = 0;

/** A page with the demo in a contrast theme, with nothing that moves. */
async function open(slug, colorScheme) {
  const context = await browser.newContext({
    viewport: { width: 900, height: 900 },
    forcedColors: 'active',
    reducedMotion: 'reduce',
    colorScheme,
  });
  const page = await context.newPage();
  await page.goto(`${url}/docs/components/${slug}`, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('.officina-ui.rounded-b-lg *');
    return Boolean(el && Object.keys(el).some((key) => key.startsWith('__reactProps')));
  });
  await page.addStyleTag({
    content:
      '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }',
  });
  await demo(page).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  return page;
}

async function checkSlug(slug, colorScheme) {
  const fail = (message) => failures.push(`${slug} (${colorScheme}): ${message}`);
  /** Runs one check on a fresh page, and reports an error in it as a failure. */
  const run = async (check) => {
    const page = await open(slug, colorScheme);
    try {
      const done = await check(page);
      checks += done;
    } catch (error) {
      fail(String(error.message).split('\n')[0]);
    } finally {
      await page.context().close();
    }
  };
  const settle = async (page) => {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(200);
  };

  await run(async (page) => {
    // Start just before the demo.
    await demo(page).evaluate((el) => {
      const start = document.createElement('span');
      start.tabIndex = -1;
      el.before(start);
      start.focus({ preventScroll: true });
    });
    const stops = await checkFocus(page, 'demo', fail);
    const controls = demo(page).locator('button:enabled, input:enabled, a[href]');
    if (stops === 0 && (await controls.count()) > 0) fail('found nothing to focus in the demo');
    return stops;
  });
  if (POPUPS[slug]) {
    await run(async (page) => {
      await POPUPS[slug](page).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(400);
      const stops = await checkFocus(page, 'popup', fail);
      if (stops === 0) fail('found nothing to focus in the popup');
      return stops;
    });
  }
  if (CLICKED[slug]) {
    await run(async (page) => {
      const control = CLICKED[slug](page);
      const id = await control.getAttribute('id');
      const target = id ? page.locator(`[id="${id}"]`) : control;
      const before = await target.screenshot();
      await target.click();
      await page.evaluate(() => document.activeElement.blur());
      await settle(page);
      const { pixels } = await compare(page, before, await target.screenshot());
      if (pixels < VISIBLE_PIXELS) fail('checked and not checked look the same');
      return 1;
    });
  }
  if (FILLED[slug]) {
    await run(async (page) => {
      const [selected, other] = await FILLED[slug](page);
      await settle(page);
      const { main } = await compare(page, await selected.screenshot(), await other.screenshot());
      if (main < 3) fail('selected and not selected look the same');
      return 1;
    });
  }
  if (ARROWS[slug]) {
    await run(async (page) => {
      await ARROWS[slug](page).click();
      await settle(page);
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(100);
      const before = await page.screenshot();
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(100);
      const { pixels } = await compare(page, before, await page.screenshot());
      if (pixels < VISIBLE_PIXELS) fail('the item that the arrow keys point at does not show');
      return 1;
    });
  }
}

try {
  const queue = slugs.flatMap((slug) => [
    [slug, 'light'],
    [slug, 'dark'],
  ]);
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        try {
          await checkSlug(...next);
        } catch (error) {
          failures.push(`${next.join(' ')}: ${String(error.message).split('\n')[0]}`);
        }
      }
    }),
  );
} finally {
  await browser.close();
  stop();
}

console.log(
  `${checks} focus and state checks on ${slugs.length} components, in a light and a dark contrast theme.`,
);
if (failures.length > 0) {
  console.error(`Not visible in a contrast theme:\n  ${failures.sort().join('\n  ')}`);
  process.exit(1);
}
