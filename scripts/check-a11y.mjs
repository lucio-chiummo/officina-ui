/**
 * Scans the live demos of every component page in the docs with axe-core, in
 * Chrome, in the light and the dark theme. Only the demo previews are scanned,
 * not the docs site around them. Writes a report and fails on serious or
 * critical violations.
 *
 * Run: pnpm build:ui && pnpm build:docs && node scripts/check-a11y.mjs
 *      [--url http://localhost:3000] [--only button,modal] [--out a11y-report]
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
  },
});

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
      // Code samples are the docs' own, highlighted by the docs site.
      { include: previews.map((preview) => [preview]), exclude: [['pre']] },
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
const results = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  for (const slug of pages) {
    try {
      await page.goto(`${url}/docs/components/${slug}`, {
        waitUntil: 'networkidle',
        timeout: 60_000,
      });
      await page.addScriptTag({ content: axeSource });
      const light = await scan(page);
      // Each preview has its own Light/Dark switch.
      for (const button of await page.getByRole('button', { name: 'Dark', exact: true }).all()) {
        await button.click();
      }
      await page.waitForTimeout(300);
      const dark = await scan(page);
      results.push({
        slug,
        previews: light.previews,
        light: light.violations,
        dark: dark.violations,
      });
      const count = (list) => list.reduce((n, v) => n + v.nodes.length, 0);
      console.log(
        `${slug.padEnd(24)} light ${count(light.violations)}  dark ${count(dark.violations)}`,
      );
    } catch (error) {
      results.push({ slug, error: String(error.message).split('\n')[0] });
      console.log(`${slug.padEnd(24)} ERROR ${String(error.message).split('\n')[0]}`);
    }
  }
} finally {
  await browser.close();
  stop();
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

const serious = rules.filter(([, r]) => r.impact === 'serious' || r.impact === 'critical');
console.log(
  `\n${rules.length} rules violated, ${serious.length} serious or critical. Report: ${values.out}/report.md`,
);
process.exit(serious.length > 0 ? 1 : 0);
