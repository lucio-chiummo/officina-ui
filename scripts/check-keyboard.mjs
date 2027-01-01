/**
 * Keyboard tests in a real browser: drives the docs demos of core components
 * with the keyboard only, in Chrome, and checks each behaves as the WAI-ARIA
 * Authoring Practices describe.
 *
 * Run: pnpm build:ui && pnpm build:docs && node scripts/check-keyboard.mjs
 *      [--url http://localhost:3000] [--only modal,tabs]
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    only: { type: 'string' },
    port: { type: 'string', default: '3211' },
  },
});

/** Waits until `check` stops throwing, or fails with its last error. */
async function eventually(check, timeout = 5000) {
  let last;
  for (let waited = 0; waited < timeout; waited += 50) {
    try {
      return await check();
    } catch (error) {
      last = error;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  throw last;
}

const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return {
      role: el?.getAttribute('role') ?? el?.tagName.toLowerCase(),
      name: el?.getAttribute('aria-label') ?? el?.textContent?.trim().slice(0, 40),
      inDialog: Boolean(el?.closest('[role="dialog"], [role="alertdialog"]')),
    };
  });

const attr = (locator, name) => locator.getAttribute(name);

/** The first demo preview on the page. */
const preview = (page) => page.locator('.officina-ui.rounded-b-lg').first();

/** A dialog opens from its button, keeps focus inside, closes on Escape and gives focus back. */
function dialogScenario(buttonName) {
  return async (page) => {
    const trigger = preview(page).getByRole('button', { name: buttonName });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.ok((await focused(page)).inDialog, 'focus moves into the dialog'),
    );
    // Let the opening transition finish, as a person would.
    await page.waitForTimeout(400);
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      assert.ok((await focused(page)).inDialog, `Tab ${i + 1} keeps focus in the dialog`);
    }
    await page.keyboard.press('Shift+Tab');
    assert.ok((await focused(page)).inDialog, 'Shift+Tab keeps focus in the dialog');
    const beforeEscape = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80));
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal(
        await page.getByRole('dialog').count(),
        0,
        `Escape closes it (focus was on ${beforeEscape})`,
      ),
    );
    await eventually(async () =>
      assert.equal((await focused(page)).name, buttonName, 'focus returns to the button'),
    );
  };
}

const SCENARIOS = {
  modal: dialogScenario('Open modal'),
  drawer: dialogScenario('Open drawer'),

  tabs: async (page) => {
    const tabs = preview(page).getByRole('tab');
    await tabs.first().focus();
    await page.keyboard.press('ArrowRight');
    await eventually(async () =>
      assert.equal(
        await attr(tabs.nth(1), 'aria-selected'),
        'true',
        'ArrowRight selects the next tab',
      ),
    );
    assert.equal((await focused(page)).role, 'tab', 'focus stays on a tab');
    await page.keyboard.press('End');
    await eventually(async () =>
      assert.equal(await attr(tabs.last(), 'aria-selected'), 'true', 'End selects the last tab'),
    );
    await page.keyboard.press('Home');
    await eventually(async () =>
      assert.equal(await attr(tabs.first(), 'aria-selected'), 'true', 'Home selects the first tab'),
    );
    await page.keyboard.press('Tab');
    assert.equal((await focused(page)).role, 'tabpanel', 'Tab moves to the panel');
  },

  // Headless UI keeps focus on the menu and points at the active item with
  // aria-activedescendant, one of the two patterns the APG allows.
  menu: async (page) => {
    const trigger = preview(page).getByRole('button', { name: 'Open menu' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu');
    const active = async () => {
      const id = await attr(menu, 'aria-activedescendant');
      assert.ok(id, 'the menu points at an active item');
      assert.equal(await page.locator(`[id="${id}"]`).getAttribute('role'), 'menuitem');
      return id;
    };
    const first = await eventually(active);
    await page.keyboard.press('ArrowDown');
    await eventually(async () =>
      assert.notEqual(await active(), first, 'ArrowDown moves to the next item'),
    );
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal((await focused(page)).name, 'Open menu', 'Escape closes and gives focus back'),
    );
  },

  accordion: async (page) => {
    const header = preview(page).getByRole('button', { name: 'Token-aware styling' });
    await header.focus();
    const before = await attr(header, 'aria-expanded');
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.notEqual(await attr(header, 'aria-expanded'), before, 'Enter toggles the panel'),
    );
    await page.keyboard.press('Space');
    await eventually(async () =>
      assert.equal(await attr(header, 'aria-expanded'), before, 'Space toggles it back'),
    );
  },

  radiogroup: async (page) => {
    const radios = preview(page).getByRole('radio');
    const checked = preview(page).getByRole('radio', { checked: true });
    await checked.focus();
    const name = (await focused(page)).name;
    await page.keyboard.press('ArrowRight');
    await eventually(async () => {
      const now = await focused(page);
      assert.notEqual(now.name, name, 'ArrowRight moves to the next option');
      assert.equal(
        await preview(page).getByRole('radio', { checked: true }).count(),
        1,
        'one option stays checked',
      );
    });
    assert.ok((await radios.count()) > 1);
  },

  slider: async (page) => {
    const thumb = preview(page).getByRole('slider').first();
    await thumb.focus();
    const before = Number(await attr(thumb, 'aria-valuenow'));
    await page.keyboard.press('ArrowRight');
    await eventually(async () =>
      assert.equal(
        Number(await attr(thumb, 'aria-valuenow')),
        before + 1,
        'ArrowRight adds one step',
      ),
    );
    await page.keyboard.press('Home');
    await eventually(async () =>
      assert.equal(
        Number(await attr(thumb, 'aria-valuenow')),
        Number(await attr(thumb, 'aria-valuemin')),
        'Home goes to the minimum',
      ),
    );
  },

  tooltip: async (page) => {
    const trigger = preview(page).getByRole('button', { name: 'Top' });
    await trigger.focus();
    await eventually(async () =>
      assert.equal(await page.getByRole('tooltip').count(), 1, 'focus shows the tooltip'),
    );
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal(await page.getByRole('tooltip').count(), 0, 'Escape hides it'),
    );
  },

  // The demo's button sends Cmd/Ctrl+K: pressing it here would also open the docs' own search.
  commandpalette: async (page) => {
    await preview(page).getByRole('button').first().focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.ok((await focused(page)).inDialog, 'the shortcut opens it with focus inside'),
    );
    const beforeEscape = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80));
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal(
        await page.getByRole('dialog').count(),
        0,
        `Escape closes it (focus was on ${beforeEscape})`,
      ),
    );
  },

  combobox: async (page) => {
    const input = preview(page).getByRole('combobox').first();
    await input.focus();
    await page.keyboard.press('ArrowDown');
    await eventually(async () =>
      assert.equal(await attr(input, 'aria-expanded'), 'true', 'ArrowDown opens the list'),
    );
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.equal(await attr(input, 'aria-expanded'), 'false', 'Enter picks an option and closes'),
    );
    assert.notEqual(await input.inputValue(), '', 'the input shows the option');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal(await attr(input, 'aria-expanded'), 'false', 'Escape closes the list'),
    );
  },
};

const selected = Object.entries(SCENARIOS).filter(
  ([slug]) => !values.only || values.only.split(',').includes(slug),
);

async function startDocs() {
  if (values.url) return { url: values.url, stop: () => {} };
  const url = `http://localhost:${values.port}`;
  const server = spawn(
    'pnpm',
    ['--filter', '@officina/docs', 'exec', 'next', 'start', '-p', values.port],
    {
      cwd: root,
      stdio: 'ignore',
      detached: true,
    },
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

const { url, stop } = await startDocs();
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' },
);
const failures = [];
try {
  for (const [slug, scenario] of selected) {
    const page = await browser.newPage();
    try {
      await page.goto(`${url}/docs/components/${slug}`, {
        waitUntil: 'networkidle',
        timeout: 60_000,
      });
      // Keys pressed before React hydrates the demo reach no handler.
      await page.waitForFunction(() => {
        const el = document.querySelector('.officina-ui.rounded-b-lg *');
        return Boolean(el && Object.keys(el).some((key) => key.startsWith('__reactProps')));
      });
      await scenario(page);
      console.log(`✓ ${slug}`);
    } catch (error) {
      failures.push(slug);
      console.log(`✗ ${slug}: ${String(error.message).split('\n')[0]}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
  stop();
}
if (failures.length > 0) process.exit(1);
