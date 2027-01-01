/**
 * Scans the live demos of every component page in the docs with axe-core, in
 * Chrome, in the light and the dark theme. Only the demo previews are scanned,
 * not the docs site around them. Writes a report and fails on serious or
 * critical violations.
 *
 * Run: pnpm build:ui && pnpm build:docs && node scripts/check-a11y.mjs
 *      [--url http://localhost:3000] [--only button,modal] [--out a11y-report]
 *      [--workers 4]
 * Set CHROMIUM_PATH to use a specific browser instead of installed Chrome.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    only: { type: 'string' },
    out: { type: 'string', default: 'a11y-report' },
    port: { type: 'string', default: '3210' },
    workers: { type: 'string', default: '4' },
  },
});

/**
 * Violations we know of and cannot fix here. Each needs a reason. They are
 * listed in the report but do not fail the run.
 */
const KNOWN = {
  // react-big-calendar's drag-and-drop addon wraps rows and headers in its own
  // elements, which breaks the grid/row/cell structure it declares.
  'scheduler:aria-required-children': 'react-big-calendar drag-and-drop markup',
  'scheduler:aria-required-parent': 'react-big-calendar drag-and-drop markup',
};

const axeSource = readFileSync(
  createRequire(join(root, 'packages/ui/package.json')).resolve('axe-core/axe.min.js'),
  'utf8',
);
const pages = readdirSync(join(root, 'apps/docs/content/docs/components'))
  .filter((file) => file.endsWith('.mdx') && file !== 'index.mdx')
  .map((file) => file.replace(/\.mdx$/, ''))
  .filter((slug) => !values.only || values.only.split(',').includes(slug));

/** Starts the built docs site unless --url points at one. */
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

/** The axe results for every demo preview on the page. */
async function scan(page) {
  return page.evaluate(async () => {
    const previews = [...document.querySelectorAll('.officina-ui.rounded-b-lg')];
    if (previews.length === 0) return { previews: 0, violations: [] };
    const { violations } = await window.axe.run(
      // Code samples are the docs' own, highlighted by the docs site with Shiki.
      { include: previews.map((preview) => [preview]), exclude: [['pre:has([style*="--shiki"])']] },
      {
        resultTypes: ['violations'],
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        },
        // About the whole page, which a demo is not.
        rules: {
          region: { enabled: false },
          'landmark-one-main': { enabled: false },
          'landmark-unique': { enabled: false },
          'page-has-heading-one': { enabled: false },
        },
      },
    );
    return {
      previews: previews.length,
      violations: violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.map((n) => ({
          target: n.target.join(' '),
          html: n.html.slice(0, 200),
          summary: n.failureSummary,
        })),
      })),
    };
  });
}

const { url, stop } = await startDocs();
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' },
);
/** Scans one component page in both themes. */
async function check(page, slug) {
  await page.goto(`${url}/docs/components/${slug}`, {
    waitUntil: 'networkidle',
    timeout: 60_000,
  });
  // Each preview has its own Light/Dark switch, which does nothing before React hydrates it.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.officina-ui.rounded-b-lg')].every((preview) =>
      Object.keys(preview).some((key) => key.startsWith('__reactProps')),
    ),
  );
  // Some components, such as Scrollbar, finish setting up when the browser is idle. Twice, for work
  // that the first idle moment starts.
  await page.evaluate(async () => {
    for (let i = 0; i < 2; i++) await new Promise((resolve) => requestIdleCallback(resolve));
  });
  await page.addScriptTag({ content: axeSource });
  const light = await scan(page);
  for (const button of await page.getByRole('button', { name: 'Dark', exact: true }).all()) {
    await button.click();
  }
  // Fails the page if a preview stays light: the second scan would repeat the first.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.officina-ui.rounded-b-lg')].every((preview) =>
      preview.classList.contains('dark'),
    ),
  );
  await page.waitForTimeout(300);
  const dark = await scan(page);
  return {
    slug,
    previews: light.previews,
    light: light.violations,
    dark: dark.violations,
  };
}

const results = [];
try {
  const queue = pages.map((slug, index) => [slug, index]);
  const worker = async () => {
    // A context each, so that no page shares storage with one open at the same time.
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [slug, index] = next;
      try {
        const result = await check(page, slug);
        // By index: the report keeps the order of the pages, whichever is done first.
        results[index] = result;
        const count = (list) => list.reduce((n, v) => n + v.nodes.length, 0);
        console.log(`${slug.padEnd(24)} light ${count(result.light)}  dark ${count(result.dark)}`);
      } catch (error) {
        results[index] = { slug, error: String(error.message).split('\n')[0] };
        console.log(`${slug.padEnd(24)} ERROR ${results[index].error}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Number(values.workers) }, worker));
} finally {
  await browser.close();
  stop();
}

// Object.keys leaves out pages that no worker got to.
if (pages.length === 0 || Object.keys(results).length !== pages.length) {
  console.error(`Scanned ${Object.keys(results).length} of ${pages.length} pages.`);
  process.exit(1);
}

// ── Report ────────────────────────────────────────────────────────────────────

const outDir = resolve(root, values.out);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'report.json'), `${JSON.stringify(results, null, 2)}\n`);

const byRule = new Map();
for (const result of results) {
  for (const theme of ['light', 'dark']) {
    for (const v of result[theme] ?? []) {
      const entry = byRule.get(v.id) ?? { help: v.help, impact: v.impact, pages: new Map() };
      const key = `${result.slug} (${theme})`;
      entry.pages.set(key, (entry.pages.get(key) ?? 0) + v.nodes.length);
      byRule.set(v.id, entry);
    }
  }
}
const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const rules = [...byRule.entries()].sort(([, a], [, b]) => order[a.impact] - order[b.impact]);
writeFileSync(
  join(outDir, 'report.md'),
  [
    '# Accessibility scan of the docs demos',
    '',
    `${results.length} pages, scanned with axe-core in Chrome, light and dark.`,
    '',
    '| Rule | Impact | Pages | Elements |',
    '| --- | --- | --- | --- |',
    ...rules.map(
      ([id, r]) =>
        `| \`${id}\`: ${r.help} | ${r.impact} | ${new Set([...r.pages.keys()].map((k) => k.split(' ')[0])).size} | ${[...r.pages.values()].reduce((a, b) => a + b, 0)} |`,
    ),
    '',
    ...rules.flatMap(([id, r]) => [
      `## ${id}`,
      '',
      ...[...r.pages.entries()].map(([key, n]) => `- ${key}: ${n}`),
      '',
    ]),
    '## Known and not fixed here',
    '',
    ...Object.entries(KNOWN).map(([key, reason]) => `- ${key}: ${reason}`),
    '',
    ...(results.some((r) => r.error)
      ? [
          '## Pages that failed to load',
          '',
          ...results.filter((r) => r.error).map((r) => `- ${r.slug}: ${r.error}`),
          '',
        ]
      : []),
  ].join('\n'),
);

const failing = results.flatMap((result) =>
  ['light', 'dark'].flatMap((theme) =>
    (result[theme] ?? [])
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .filter((v) => !KNOWN[`${result.slug}:${v.id}`])
      .map((v) => `${result.slug} (${theme}): ${v.id}`),
  ),
);
const broken = results.filter((r) => r.error).map((r) => `${r.slug}: ${r.error}`);
console.log(`\n${rules.length} rules violated. Report: ${values.out}/report.md`);
if (failing.length > 0 || broken.length > 0) {
  console.error(
    `Serious or critical, and not known:\n  ${[...new Set(failing), ...broken].join('\n  ')}`,
  );
  process.exit(1);
}
console.log(
  `No serious or critical violations besides the ${Object.keys(KNOWN).length} known ones.`,
);
