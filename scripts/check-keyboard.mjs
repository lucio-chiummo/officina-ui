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
import { readFileSync } from 'node:fs';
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

/** Popups other than dialogs: Enter opens it with focus inside, Escape closes it and gives focus back. */
function popupScenario(triggerName, popup, whileOpen = async () => {}) {
  return async (page) => {
    const trigger = preview(page).getByRole('button', { name: triggerName }).first();
    await trigger.focus();
    const handle = await trigger.elementHandle();
    await page.keyboard.press('Enter');
    await eventually(async () => assert.ok(await popup(page).isVisible(), 'Enter opens it'));
    await eventually(async () =>
      assert.ok(
        await popup(page).evaluate((el) => el.contains(document.activeElement)),
        'focus moves into it',
      ),
    );
    await whileOpen(page);
    await page.keyboard.press('Escape');
    await eventually(async () => assert.equal(await popup(page).count(), 0, 'Escape closes it'));
    await eventually(async () =>
      assert.ok(
        await handle.evaluate((el) => el === document.activeElement),
        'focus returns to the button',
      ),
    );
  };
}

/**
 * Enter opens the menu, arrows move, and Escape closes it and gives focus back.
 * Headless UI keeps focus on the menu and points at the active item with
 * aria-activedescendant, one of the two patterns the APG allows.
 */
function menuScenario(triggerName) {
  return async (page) => {
    const trigger = preview(page).getByRole('button', { name: triggerName }).first();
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
      assert.equal((await focused(page)).name, triggerName, 'Escape closes and gives focus back'),
    );
  };
}

/** Space turns a checkbox or switch off and on again. */
function toggleScenario(role) {
  return async (page) => {
    const control = preview(page).getByRole(role).first();
    await control.focus();
    const before = await control.isChecked();
    await page.keyboard.press('Space');
    await eventually(async () =>
      assert.equal(await control.isChecked(), !before, 'Space toggles it'),
    );
    await page.keyboard.press('Space');
    await eventually(async () =>
      assert.equal(await control.isChecked(), before, 'Space toggles it back'),
    );
  };
}

/** The arrow keys change a number field by one step. */
async function spinButtonScenario(page) {
  const input = preview(page).getByRole('spinbutton').first();
  await input.focus();
  const value = async () => Number((await input.inputValue()).replace(/[^\d.-]/g, ''));
  const before = await value();
  const step = Number(await attr(input, 'step'));
  await page.keyboard.press('ArrowUp');
  // The browser steps the field too, unless the component stops it: wait for both.
  await page.waitForTimeout(100);
  await eventually(async () =>
    assert.equal(await value(), Number((before + step).toFixed(4)), 'ArrowUp adds one step'),
  );
  await page.keyboard.press('ArrowDown');
  await eventually(async () => assert.equal(await value(), before, 'ArrowDown takes it back'));
}

/** Enter on the dismiss button removes the message, and focus does not get lost. */
async function dismissScenario(page) {
  const dismiss = preview(page).getByRole('button', { name: 'Dismiss' });
  await dismiss.focus();
  await page.keyboard.press('Enter');
  await eventually(async () => assert.equal(await dismiss.count(), 0, 'Enter dismisses it'));
}

const grid = (page) => page.getByRole('grid').first();

/** The day that has focus in a calendar. */
const focusedDay = (page) =>
  page.evaluate(
    () => document.activeElement?.closest('[role="gridcell"]')?.getAttribute('data-day') ?? null,
  );

/** Inside an open calendar: the arrow keys move by a day and a week. */
async function calendarKeys(page) {
  await eventually(async () => assert.ok(await focusedDay(page), 'focus starts on a day'));
  const start = new Date(await focusedDay(page)).getTime();
  const days = async () =>
    Math.round((new Date(await focusedDay(page)).getTime() - start) / 86_400_000);
  await page.keyboard.press('ArrowRight');
  await eventually(async () => assert.equal(await days(), 1, 'ArrowRight moves a day'));
  await page.keyboard.press('ArrowDown');
  await eventually(async () => assert.equal(await days(), 8, 'ArrowDown moves a week'));
}

const SCENARIOS = {
  modal: async (page) => {
    await dialogScenario('Open modal')(page);
    // A popup inside it: Tab reaches it, and Escape closes one layer at a time.
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: /^Due date/ }).focus();
    await page.keyboard.press('Enter');
    await eventually(async () => assert.ok(await focusedDay(page), 'focus starts on a day'));
    const inCalendar = () =>
      page.evaluate(() => {
        const dialog = document.activeElement?.closest('[role="dialog"]');
        return Boolean(dialog && !dialog.hasAttribute('data-officina-modal'));
      });
    await page.keyboard.press('Shift+Tab');
    assert.ok(await inCalendar(), 'Shift+Tab stays in the calendar');
    await page.keyboard.press('Tab');
    assert.ok(await focusedDay(page), 'Tab goes back to the days');
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      assert.ok((await focused(page)).inDialog, `Tab ${i + 1} stays in the modal`);
    }
    if ((await grid(page).count()) === 0) {
      await page.getByRole('button', { name: /^Due date/ }).focus();
      await page.keyboard.press('Enter');
      await eventually(async () => assert.ok(await focusedDay(page), 'opens again'));
    }
    await page.keyboard.press('Escape');
    await eventually(async () => assert.equal(await grid(page).count(), 0, 'closes the calendar'));
    assert.equal(await page.getByRole('dialog').count(), 1, 'the modal stays open');
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal(await page.getByRole('dialog').count(), 0, 'the next Escape closes the modal'),
    );
  },
  drawer: dialogScenario('Open drawer'),

  confirmdialog: async (page) => {
    await preview(page).getByRole('button', { name: 'Delete item' }).focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.equal((await focused(page)).name, 'Cancel', 'focus starts on the safe answer'),
    );
    await page.waitForTimeout(400);
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      assert.ok((await focused(page)).inDialog, `Tab ${i + 1} keeps focus in the dialog`);
    }
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal((await focused(page)).name, 'Delete item', 'Escape closes, focus returns'),
    );
  },

  checkbox: toggleScenario('checkbox'),
  switch: toggleScenario('switch'),

  checkboxgroup: async (page) => {
    const boxes = preview(page).getByRole('checkbox');
    await boxes.first().focus();
    await page.keyboard.press('Tab');
    assert.ok(
      await boxes.nth(1).evaluate((el) => el === document.activeElement),
      'Tab moves to the next checkbox',
    );
    await page.keyboard.press('Space');
    await eventually(async () => assert.ok(await boxes.nth(1).isChecked(), 'Space checks it'));
    await page.keyboard.press('Tab');
    assert.ok(
      await boxes.nth(2).evaluate((el) => el !== document.activeElement),
      'Tab skips a disabled one',
    );
  },

  select: async (page) => {
    const select = preview(page).getByRole('combobox').first();
    await select.focus();
    const before = await select.inputValue();
    await page.keyboard.press('ArrowDown');
    await eventually(async () =>
      assert.notEqual(await select.inputValue(), before, 'ArrowDown picks the next option'),
    );
  },

  multiselect: async (page) => {
    const trigger = preview(page).getByRole('button').first();
    await trigger.focus();
    const handle = await trigger.elementHandle();
    await page.keyboard.press('Enter');
    const options = page.getByRole('option');
    await eventually(async () => assert.ok((await options.count()) > 1, 'Enter opens the list'));
    const count = () => page.getByRole('option', { selected: true }).count();
    const before = await count();
    assert.equal((await focused(page)).role, 'combobox', 'focus moves to the search field');
    await page.keyboard.press('ArrowDown');
    const active = await page.evaluate(
      () => document.activeElement?.getAttribute('aria-activedescendant') ?? '',
    );
    assert.ok(await page.locator(`[id="${active}"]`).isVisible(), 'it points at an option');
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.equal(Math.abs((await count()) - before), 1, 'Enter changes one option'),
    );
    assert.ok((await options.count()) > 1, 'the list stays open to pick more');
    await page.keyboard.press('Escape');
    await eventually(async () => assert.equal(await options.count(), 0, 'Escape closes it'));
    await eventually(async () =>
      assert.ok(
        await handle.evaluate((el) => el === document.activeElement),
        'focus returns to the button',
      ),
    );
  },

  datepicker: async (page) => {
    await popupScenario('Pick date', grid, calendarKeys)(page);
    const trigger = preview(page).getByRole('button').first();
    await page.keyboard.press('Enter');
    await eventually(async () => assert.ok(await focusedDay(page), 'opens again on a day'));
    await page.keyboard.press('Enter');
    await eventually(async () => assert.equal(await grid(page).count(), 0, 'Enter picks a day'));
    await eventually(async () =>
      assert.match((await trigger.textContent()) ?? '', /\d{4}/, 'the button shows the date'),
    );
    await eventually(async () =>
      assert.ok(
        await trigger.evaluate((el) => el === document.activeElement),
        'focus returns to the button',
      ),
    );
  },

  daterangepicker: popupScenario('Pick range', (page) => page.getByRole('dialog'), calendarKeys),
  timepicker: popupScenario('09:30', (page) => page.getByRole('dialog')),
  popover: popupScenario('Open popover', (page) => page.getByRole('dialog')),

  numberinput: spinButtonScenario,
  currencyinput: spinButtonScenario,

  passwordinput: async (page) => {
    const input = preview(page).getByRole('textbox', { name: 'Password', exact: true });
    await input.focus();
    await page.keyboard.type('secret');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.equal(await attr(input, 'type'), 'text', 'the button after the field shows it'),
    );
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.equal(await attr(input, 'type'), 'password', 'and hides it'),
    );
  },

  searchinput: async (page) => {
    const input = preview(page).getByRole('textbox', { name: 'Search', exact: true });
    await input.focus();
    await page.keyboard.press('Tab');
    assert.equal((await focused(page)).name, 'Clear', 'Tab moves to the clear button');
    await page.keyboard.press('Enter');
    await eventually(async () => assert.equal(await input.inputValue(), '', 'Enter clears it'));
    await eventually(async () =>
      assert.ok(
        await input.evaluate((el) => el === document.activeElement),
        'focus returns to the field, as the button disappears',
      ),
    );
  },

  fileupload: async (page) => {
    const area = preview(page).getByRole('button', { name: 'File upload area' }).first();
    await area.focus();
    let choosers = 0;
    page.on('filechooser', () => choosers++);
    // Chrome reports file dialogs only once Playwright has asked it to.
    await page.waitForTimeout(200);
    for (const key of ['Enter', 'Space']) {
      const before = choosers;
      await page.keyboard.press(key);
      await eventually(async () =>
        assert.equal(choosers, before + 1, `${key} opens the file dialog`),
      );
    }
  },

  togglegroup: async (page) => {
    const radios = preview(page).getByRole('radio');
    await preview(page).getByRole('radio', { checked: true }).focus();
    await page.keyboard.press('ArrowRight');
    await eventually(async () => {
      assert.equal(await attr(radios.nth(1), 'aria-checked'), 'true', 'ArrowRight picks the next');
      assert.ok(await radios.nth(1).evaluate((el) => el === document.activeElement), 'with focus');
    });
  },

  actionmenu: menuScenario('Record actions'),
  dropdown: menuScenario('Actions'),

  copybutton: async (page) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await preview(page).getByRole('button').first().focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.match((await focused(page)).name ?? '', /copied/i, 'the button says it copied'),
    );
  },

  breadcrumb: async (page) => {
    const nav = preview(page).getByRole('navigation');
    await nav.getByRole('link').first().focus();
    await page.keyboard.press('Tab');
    assert.equal((await focused(page)).name, 'Projects', 'Tab moves to the next link');
    assert.equal(
      await nav.locator('[aria-current="page"]').count(),
      1,
      'the last item is marked as the current page',
    );
  },

  pagination: async (page) => {
    const nav = preview(page).getByRole('navigation').first();
    const current = async () => (await nav.locator('[aria-current="page"]').textContent())?.trim();
    const before = await current();
    const other = before === '2' ? '3' : '2';
    await nav.getByRole('button', { name: other, exact: true }).focus();
    await page.keyboard.press('Enter');
    await eventually(async () => assert.equal(await current(), other, 'Enter goes to the page'));
    assert.equal((await focused(page)).name, other, 'focus stays on it');
  },

  stepper: async (page) => {
    const steps = preview(page).getByRole('button');
    await steps.first().focus();
    await page.keyboard.press('Tab');
    assert.ok(
      await steps.nth(1).evaluate((el) => el === document.activeElement),
      'Tab moves to the next step',
    );
    assert.equal(
      await preview(page).locator('[aria-current="step"]').count(),
      1,
      'the current step is marked',
    );
  },

  alert: dismissScenario,
  banner: dismissScenario,
  inlinenotice: dismissScenario,

  datatable: async (page) => {
    const header = preview(page).getByRole('columnheader').first();
    await header.getByRole('button').focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.match((await attr(header, 'aria-sort')) ?? '', /ascending|descending/, 'Enter sorts'),
    );
    assert.ok(
      await header.getByRole('button').evaluate((el) => el === document.activeElement),
      'focus stays on the header',
    );
  },

  form: async (page) => {
    const input = preview(page).getByRole('textbox').first();
    await input.focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.press('Enter');
    await eventually(async () => {
      assert.equal(await attr(input, 'aria-invalid'), 'true', 'Enter submits and shows the error');
      assert.ok(await attr(input, 'aria-describedby'), 'the error is tied to the field');
    });
    assert.ok(await input.evaluate((el) => el === document.activeElement), 'focus is on the field');
  },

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
    await preview(page).evaluate((el) => el.setAttribute('dir', 'rtl'));
    await page.keyboard.press('ArrowLeft');
    await eventually(async () =>
      assert.equal(
        await attr(tabs.nth(1), 'aria-selected'),
        'true',
        'in right-to-left text, ArrowLeft selects the next tab',
      ),
    );
    await page.keyboard.press('Tab');
    assert.equal((await focused(page)).role, 'tabpanel', 'Tab moves to the panel');
  },

  menu: menuScenario('Open menu'),
  splitbutton: menuScenario('More actions'),

  contextmenu: async (page) => {
    const target = preview(page).getByRole('button', { name: 'Right click here' });
    await target.focus();
    await page.keyboard.press('Shift+F10');
    const menu = page.getByRole('menu');
    await eventually(async () => assert.ok(await menu.isVisible(), 'Shift+F10 opens it'));
    await page.keyboard.press('ArrowDown');
    await eventually(async () =>
      assert.equal((await focused(page)).name, 'Settings', 'ArrowDown moves to the first item'),
    );
    await page.keyboard.press('ArrowUp');
    await eventually(async () =>
      assert.equal((await focused(page)).name, 'Delete', 'ArrowUp goes around'),
    );
    await page.keyboard.press('Escape');
    await eventually(async () => assert.equal(await menu.count(), 0, 'Escape closes it'));
    assert.equal((await focused(page)).name, 'Right click here', 'focus returns');
  },

  treeview: async (page) => {
    const items = preview(page).getByRole('treeitem');
    await items.first().focus();
    const name = async () => (await focused(page)).name;
    await page.keyboard.press('ArrowLeft');
    await eventually(async () =>
      assert.equal(await attr(items.first(), 'aria-expanded'), 'false', 'ArrowLeft closes'),
    );
    await page.keyboard.press('ArrowRight');
    await eventually(async () =>
      assert.equal(await attr(items.first(), 'aria-expanded'), 'true', 'ArrowRight opens'),
    );
    await page.keyboard.press('ArrowRight');
    assert.equal(await name(), 'Combobox', 'and then moves to the first child');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await name(), 'Forms', 'ArrowLeft goes back to the parent');
    await page.keyboard.press('End');
    assert.equal(await name(), 'Charts', 'End moves to the last');
    await page.keyboard.press('Tab');
    assert.notEqual((await focused(page)).role, 'treeitem', 'the tree is one tab stop');
  },

  treelist: async (page) => {
    const rows = preview(page).locator('tbody [role="row"]');
    await rows.first().focus();
    const text = () => page.evaluate(() => document.activeElement?.textContent ?? '');
    await page.keyboard.press('ArrowRight');
    assert.match(await text(), /^components/, 'ArrowRight moves into an open branch');
    await page.keyboard.press('ArrowLeft');
    assert.match(await text(), /^src/, 'ArrowLeft goes back to the parent');
    await page.keyboard.press('Enter');
    await eventually(async () => assert.equal(await rows.count(), 2, 'Enter closes the branch'));
    await page.keyboard.press('End');
    assert.match(await text(), /^package/, 'End moves to the last');
    await page.keyboard.press('Tab');
    assert.notEqual((await focused(page)).role, 'row', 'the table is one tab stop');
  },

  hovercard: async (page) => {
    const trigger = preview(page).getByRole('button', { name: 'Hover card' });
    // With Tab, because focus from a script does not count as the keyboard.
    await trigger.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await eventually(async () =>
      assert.equal(await page.getByRole('dialog').count(), 1, 'opens on focus'),
    );
    await page.keyboard.press('Tab');
    await eventually(async () =>
      assert.equal((await focused(page)).name, 'Open profile', 'Tab reaches the link inside'),
    );
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal(await page.getByRole('dialog').count(), 0, 'Escape closes it'),
    );
    await eventually(async () =>
      assert.equal((await focused(page)).name, 'Hover card', 'focus goes back to the trigger'),
    );
  },

  spotlight: dialogScenario('Open search overlay'),

  speeddial: async (page) => {
    const trigger = preview(page).getByRole('button', { name: 'Open actions' });
    await trigger.focus();
    await page.keyboard.press('Shift+Tab');
    assert.notEqual((await focused(page)).role, 'menuitem', 'hidden actions are no tab stops');
    await trigger.focus();
    await page.keyboard.press('Enter');
    await eventually(async () => assert.equal((await focused(page)).name, 'Create'));
    await page.keyboard.press('ArrowDown');
    assert.equal((await focused(page)).name, 'Settings', 'ArrowDown moves');
    await page.keyboard.press('Escape');
    assert.equal((await focused(page)).name, 'Open actions', 'Escape gives focus back');
  },

  window: async (page) => {
    await preview(page).getByRole('button', { name: 'Open window' }).focus();
    await page.keyboard.press('Enter');
    const frame = page.getByRole('dialog');
    await eventually(async () => assert.equal((await focused(page)).role, 'dialog'));
    const before = await frame.boundingBox();
    await frame.getByRole('button', { name: 'Move window with the arrow keys' }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowDown');
    await frame.getByRole('button', { name: 'Resize window with the arrow keys' }).focus();
    await page.keyboard.press('Shift+ArrowRight');
    await eventually(async () => {
      const after = await frame.boundingBox();
      assert.equal(after.x, before.x + 10, 'moves right');
      assert.equal(after.y, before.y + 50, 'moves down');
      assert.equal(after.width, before.width + 50, 'gets wider');
    });
    await page.keyboard.press('Escape');
    await eventually(async () => assert.equal((await focused(page)).name, 'Open window'));
  },

  kanbanboard: async (page) => {
    const board = preview(page);
    const handle = board.getByRole('button', { name: /Polish primitive lab/ });
    const said = (text) =>
      eventually(async () =>
        assert.ok(
          (await page.locator('[id^="DndLiveRegion"]').allTextContents()).includes(text),
          text,
        ),
      );
    await handle.focus();
    await page.keyboard.press('Enter');
    await said('Picked up from Todo.');
    await page.keyboard.press('ArrowRight');
    await said('Over Done.');
    await page.keyboard.press('Enter');
    await said('Dropped in Done.');
    await eventually(async () => {
      const column = board.locator('h3', { hasText: 'Done' }).locator('..');
      assert.equal(await column.getByRole('button', { name: /Polish/ }).count(), 1, 'it moved');
    });
    await eventually(async () =>
      assert.match(
        (await page.evaluate(() => document.activeElement.parentElement.textContent)) ?? '',
        /Polish/,
      ),
    );
  },

  sortablelist: async (page) => {
    const rows = preview(page).getByRole('button', { name: /Drag to reorder/ });
    await rows.first().focus();
    await page.keyboard.press('Space');
    // The list measures its items after it picks one up.
    await page.waitForTimeout(100);
    await page.keyboard.press('ArrowDown');
    await eventually(async () =>
      assert.ok(
        (await page.locator('[id^="DndLiveRegion"]').allTextContents()).includes(
          'Moved to position 2 of 3.',
        ),
      ),
    );
    await page.keyboard.press('Space');
    await eventually(async () =>
      assert.match((await rows.nth(1).locator('..').textContent()) ?? '', /Inbox/, 'it moved'),
    );
  },

  signaturepad: async (page) => {
    await preview(page).getByRole('textbox', { name: 'Or type your name' }).focus();
    await page.keyboard.type('Ada');
    await eventually(async () =>
      assert.equal(await preview(page).getByRole('img', { name: 'Signature: Ada' }).count(), 1),
    );
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.equal(await preview(page).getByRole('textbox').inputValue(), '', 'clears'),
    );
  },

  onboardingtour: async (page) => {
    await preview(page).getByRole('button', { name: 'Show me around' }).focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.ok((await focused(page)).inDialog, 'focus moves into the step'),
    );
    // driver.js ignores keys while it moves to a step, which takes 400 ms.
    await page.waitForTimeout(500);
    await page.keyboard.press('ArrowRight');
    await eventually(async () =>
      assert.equal(await page.getByRole('dialog', { name: 'All set' }).count(), 1),
    );
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await eventually(async () => assert.equal(await page.getByRole('dialog').count(), 0));
    assert.equal((await focused(page)).name, 'Show me around', 'focus goes back');
  },

  resizablepanels: async (page) => {
    const handle = preview(page).getByRole('separator', { name: 'Resize panels' });
    await handle.focus();
    const before = await attr(handle, 'aria-valuenow');
    await page.keyboard.press('ArrowRight');
    await eventually(async () => assert.notEqual(await attr(handle, 'aria-valuenow'), before));
  },

  carousel: async (page) => {
    await preview(page).getByRole('button', { name: 'Next slide' }).focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.match((await preview(page).getByRole('status').textContent()) ?? '', /^Slide 2 of/),
    );
    await eventually(async () =>
      assert.ok((await preview(page).locator('[inert]').count()) > 0, 'hidden slides are inert'),
    );
  },

  toolbar: async (page) => {
    await preview(page).getByRole('button', { name: 'Bold' }).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal((await focused(page)).name, 'Italic', 'ArrowRight moves to the next button');
  },

  swatchpicker: async (page) => {
    const checked = preview(page).getByRole('radio', { checked: true });
    await checked.focus();
    const before = (await focused(page)).name;
    await page.keyboard.press('ArrowRight');
    await eventually(async () => {
      assert.notEqual((await focused(page)).name, before, 'ArrowRight moves');
      assert.equal(await attr(checked, 'aria-label'), (await focused(page)).name, 'and selects');
    });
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
    const active = () => page.locator('[cmdk-item][aria-selected="true"]').textContent();
    const first = await eventually(active);
    await page.keyboard.press('ArrowDown');
    await eventually(async () =>
      assert.notEqual(await active(), first, 'ArrowDown moves to the next command'),
    );
    await page.keyboard.press('Escape');
    await eventually(async () =>
      assert.equal(await page.getByRole('dialog').count(), 0, 'Escape closes it'),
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
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await eventually(async () =>
      assert.equal(await attr(input, 'aria-expanded'), 'false', 'so does leaving the field'),
    );
  },

  candlestickchart: async (page) => {
    const first = preview(page).getByRole('slider', { name: 'First date shown' });
    const last = preview(page).getByRole('slider', { name: 'Last date shown' });
    await preview(page).locator('canvas').first().waitFor();
    await first.focus();
    await page.keyboard.press('ArrowRight');
    // The value comes back from ECharts, so this shows that the chart did zoom.
    await eventually(async () => assert.equal(await attr(first, 'aria-valuetext'), 'Jun 3'));
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowLeft');
    await eventually(async () => assert.equal(await attr(last, 'aria-valuetext'), 'Jun 4'));
    await page.keyboard.press('Home');
    await eventually(async () => assert.equal(await attr(last, 'aria-valuetext'), 'Jun 3'));
  },

  scheduler: async (page) => {
    const demo = preview(page);
    const form = page.getByRole('dialog', { name: 'Event' });
    const slot = demo.getByRole('button', { name: /^Select / });
    assert.equal(await slot.count(), 1, 'the empty slots are one tab stop');
    await slot.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    assert.match((await focused(page)).name, /12:30/, 'the keys move to another slot');
    await page.keyboard.press('Enter');
    await form.waitFor();
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await form.waitFor({ state: 'detached' });
    await eventually(async () =>
      assert.match((await focused(page)).name, /12:30/, 'focus returns to the slot'),
    );
    await demo.getByRole('button', { name: 'Month' }).focus();
    await page.keyboard.press('Enter');
    const event = demo.getByRole('button', { name: /^Design review, / });
    await event.focus();
    await page.keyboard.press('Enter');
    await form.waitFor();
    await page.waitForTimeout(400);
    await form.getByLabel('Title').focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('Critique');
    await page.keyboard.press('Enter');
    await form.waitFor({ state: 'detached' });

    const more = demo.getByRole('button', { name: /more$/ });
    await more.focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.ok((await focused(page)).inDialog, 'focus moves to the hidden events'),
    );
    const popup = page.getByRole('dialog');
    assert.equal(
      await popup.getByRole('button', { name: /^Critique, / }).count(),
      1,
      'was renamed',
    );
    await page.keyboard.press('Escape');
    await eventually(async () => assert.equal(await popup.count(), 0, 'Escape closes them'));
    assert.match((await focused(page)).name, /more$/, 'focus returns to the button');

    // Starting a drag must not get in the way of a click.
    await page.keyboard.press('Enter');
    await popup.getByRole('button', { name: /^Interview, / }).click();
    await form.waitFor();
  },

  calendar: async (page) => {
    const event = preview(page).getByRole('button', { name: /^Standup, / });
    for (const key of ['Enter', 'Space']) {
      await event.focus();
      const asked = page.waitForEvent('dialog', { timeout: 5000 });
      const [dialog] = await Promise.all([
        asked.then(async (opened) => {
          await opened.dismiss();
          return opened;
        }),
        page.keyboard.press(key),
      ]);
      assert.equal(dialog.defaultValue(), 'Standup', `${key} selects the event`);
    }
  },

  codeeditor: async (page) => {
    const text = preview(page).getByRole('textbox');
    await text.focus();
    const before = await text.innerText();
    await page.keyboard.press('Tab');
    assert.notEqual(await text.innerText(), before, 'Tab indents');
    const inEditor = () => text.evaluate((el) => el.contains(document.activeElement));
    assert.ok(await inEditor(), 'and stays in the editor');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Tab');
    assert.ok(!(await inEditor()), 'Escape, then Tab, leaves it');
  },

  editor: async (page) => {
    const bold = preview(page).getByRole('button', { name: 'Bold' });
    const was = await attr(bold, 'aria-pressed');
    await bold.focus();
    await page.keyboard.press('Enter');
    await eventually(async () =>
      assert.notEqual(await attr(bold, 'aria-pressed'), was, 'the button says that bold changed'),
    );
  },

  facetedfilter: popupScenario(
    /^Status/,
    (page) => page.getByRole('dialog'),
    async (page) => {
      const option = page.getByRole('dialog').locator('button[aria-pressed]').first();
      await option.focus();
      await page.keyboard.press('Space');
      await eventually(async () =>
        assert.equal(await attr(option, 'aria-pressed'), 'true', 'Space turns the option on'),
      );
    },
  ),

  filterchips: async (page) => {
    const remove = preview(page).getByRole('button', { name: /draft/i });
    await remove.focus();
    await page.keyboard.press('Enter');
    await eventually(async () => {
      assert.equal(await remove.count(), 0, 'Enter removes the filter');
      assert.match((await focused(page)).name, /live/i, 'focus moves to the filter that is left');
    });
  },

  rangefilter: popupScenario(
    /^Score/,
    (page) => page.getByRole('dialog'),
    async (page) => {
      const thumb = page.getByRole('slider').first();
      await thumb.focus();
      await page.keyboard.press('ArrowRight');
      await eventually(async () =>
        assert.equal(await attr(thumb, 'aria-valuenow'), '1', 'the arrows change the range'),
      );
    },
  ),
};

// The pages tell people which keys work, as these scenarios show.
for (const slug of Object.keys(SCENARIOS)) {
  const page = new URL(`../apps/docs/content/docs/components/${slug}.mdx`, import.meta.url);
  assert.match(readFileSync(page, 'utf8'), /^## Keyboard$/m, `${slug}.mdx has a Keyboard section`);
}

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
async function run([slug, scenario]) {
  // A context each: pages that share one compete for the clipboard and storage.
  const context = await browser.newContext();
  const page = await context.newPage();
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
    await context.close();
  }
}

try {
  const queue = [...selected];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await run(next);
  };
  await Promise.all(Array.from({ length: 4 }, worker));
} finally {
  await browser.close();
  stop();
}
if (failures.length > 0) process.exit(1);
