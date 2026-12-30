/**
 * Installs the packed library in a new app outside the workspace and checks
 * that it works there: no known vulnerabilities, a clean build, and components
 * that render with their styles in both production and dev.
 *
 * Run: pnpm build:ui && pnpm check:consumer <vite6|vite7|vite8|next>
 * Set CHROMIUM_PATH to use a specific browser instead of installed Chrome.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright-core';

const TARGETS = {
  vite6: ['vite@6', '@vitejs/plugin-react@4'],
  vite7: ['vite@7', '@vitejs/plugin-react@5'],
  vite8: ['vite@8', '@vitejs/plugin-react@6'],
  next: ['next@16'],
};

const target = process.argv[2];
if (!Object.hasOwn(TARGETS, target ?? '')) {
  console.error(`Usage: pnpm check:consumer <${Object.keys(TARGETS).join('|')}>`);
  process.exit(1);
}
const isNext = target === 'next';

const uiDir = fileURLToPath(new URL('../packages/ui', import.meta.url));
const app = mkdtempSync(join(tmpdir(), `officina-${target}-`));

function run(command, args, cwd = app) {
  console.log(`$ ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function write(path, content) {
  mkdirSync(dirname(join(app, path)), { recursive: true });
  writeFileSync(join(app, path), content);
}

const EXAMPLE = `import { Button, Card, CardContent, CardHeader, CardTitle, ExportToolbar, Input, LineChart, Modal, Scheduler } from '@officina/ui';
import { useState } from 'react';

export function Example() {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardHeader><CardTitle>Workspace</CardTitle></CardHeader>
      <CardContent>
        <Input placeholder="Email" />
        <Button onClick={() => setOpen(true)}>Invite member</Button>
        <ExportToolbar data={[{ name: 'Ada' }]} filename="people" formats={['xlsx', 'pdf']} columns={[{ key: 'name', header: 'Name' }]} />
        <LineChart data={[{ month: 'Jan', sales: 1 }, { month: 'Feb', sales: 2 }]} xKey="month" series={[{ dataKey: 'sales' }]} />
        <Scheduler events={[]} onEventsChange={() => {}} />
        <Modal open={open} onClose={() => setOpen(false)} title="Invite"><p id="modal-text">Hello</p></Modal>
      </CardContent>
    </Card>
  );
}
`;
const STYLES = `import '@officina/ui/tokens.css';\nimport '@officina/ui/styles.css';\n`;

function writeApp() {
  write('package.json', JSON.stringify({ name: 'consumer', private: true, type: 'module' }));
  if (isNext) {
    write('app/example.tsx', `'use client';\n${EXAMPLE}`);
    // Button is rendered from a Server Component to cover "use client".
    write(
      'app/page.tsx',
      `import { Button } from '@officina/ui';\nimport { Example } from './example';\nexport default function Page() {\n  return <><Example /><Button>From server</Button></>;\n}\n`,
    );
    write(
      'app/layout.tsx',
      `${STYLES}import type { ReactNode } from 'react';\nexport default function Layout({ children }: { children: ReactNode }) {\n  return <html lang="en"><body className="officina-ui">{children}</body></html>;\n}\n`,
    );
  } else {
    write('src/example.tsx', EXAMPLE);
    write(
      'src/main.tsx',
      `${STYLES}import { createRoot } from 'react-dom/client';\nimport { Example } from './example';\ncreateRoot(document.getElementById('root')!).render(<Example />);\n`,
    );
    write(
      'index.html',
      `<!doctype html><html lang="en"><body class="officina-ui"><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`,
    );
    write(
      'vite.config.js',
      `import react from '@vitejs/plugin-react';\nexport default { plugins: [react()], logLevel: 'warn', build: { chunkSizeWarningLimit: 1e6 } };\n`,
    );
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer().once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function serve(args) {
  const port = await freePort();
  const bin = join(app, 'node_modules/.bin', isNext ? 'next' : 'vite');
  const host = isNext ? ['--hostname', '127.0.0.1'] : ['--host', '127.0.0.1', '--strictPort'];
  // Own process group, so stopping it also stops the workers it starts.
  const child = spawn(bin, [...args, '--port', String(port), ...host], {
    cwd: app,
    stdio: 'inherit',
    detached: true,
  });
  const url = `http://127.0.0.1:${port}/`;
  const stop = () => {
    try {
      process.kill(-child.pid);
    } catch {
      // Already gone.
    }
  };
  for (let i = 0; i < 120; i += 1) {
    if (child.exitCode !== null) break;
    const up = await fetch(url).then(
      (r) => r.ok,
      () => false,
    );
    if (up) return { url, stop };
    await new Promise((r) => setTimeout(r, 500));
  }
  stop();
  throw new Error(`Server did not start: ${args.join(' ')}`);
}

async function download(page, item) {
  await page.getByRole('button', { name: 'Export' }).click();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: item }).click(),
  ]);
  return readFileSync(await file.path());
}

async function checkPage(browser, mode, args) {
  const server = await serve(args);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(server.url);
    const button = page.getByRole('button', { name: 'Invite member' });
    await button.waitFor({ timeout: 45_000 }).catch(() => {
      throw new Error(`${mode}: the example did not render. Page errors: ${errors.join('; ')}`);
    });
    const style = (locator, property) =>
      locator.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

    assert.equal(await style(button, 'background-color'), 'rgb(79, 70, 229)', 'Button color');
    assert.equal(await style(button, 'border-radius'), '8px', 'Button radius');
    const input = page.getByPlaceholder('Email');
    assert.equal(await style(input, 'box-sizing'), 'border-box', 'Reset applies');

    // Both wrap CommonJS dependencies, which bundlers import in different ways.
    await page.locator('canvas').first().waitFor({ timeout: 15_000 });
    await page.locator('.rbc-calendar').waitFor({ timeout: 5000 });

    await page.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
    await page.waitForFunction(
      () => getComputedStyle(document.body).color === 'rgb(250, 250, 250)',
      undefined,
      { timeout: 5000 },
    );

    // XLSX and PDF writers are separate chunks; "PK" and "%PDF" are the file signatures.
    assert.equal((await download(page, 'Excel')).toString('latin1', 0, 2), 'PK');
    assert.equal((await download(page, 'PDF')).toString('latin1', 0, 4), '%PDF');

    await button.click();
    // Polled, because the portal moves its children when it mounts.
    await page.waitForFunction(
      () => {
        const text = document.querySelector('#modal-text');
        return text && getComputedStyle(text).marginTop === '0px';
      },
      undefined,
      { timeout: 5000 },
    );

    assert.deepEqual(errors, [], `${mode}: page errors`);
    console.log(`✓ ${target} ${mode}`);
  } finally {
    await page.close();
    server.stop();
  }
}

let browser;
try {
  writeApp();
  run('pnpm', ['pack', '--pack-destination', app], uiDir);
  const tarball = readdirSync(app).find((file) => file.endsWith('.tgz'));
  // Peers are left to npm on purpose: it must be able to resolve them itself.
  run('npm', ['install', '--no-fund', '--no-audit', `./${tarball}`, 'react@19', 'react-dom@19']);
  run('npm', ['audit', '--omit=dev', '--audit-level=high']);
  run('npm', [
    'install',
    '-D',
    '--no-fund',
    '--no-audit',
    ...TARGETS[target],
    'typescript@5',
    '@types/react@19',
    '@types/react-dom@19',
    '@types/node@22',
  ]);
  run(join(app, 'node_modules/.bin', isNext ? 'next' : 'vite'), ['build']);

  browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : { channel: 'chrome' },
  );
  await checkPage(browser, 'production', isNext ? ['start'] : ['preview']);
  await checkPage(browser, 'dev', isNext ? ['dev'] : []);
} finally {
  await browser?.close();
  rmSync(app, { recursive: true, force: true });
}
