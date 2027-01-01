/**
 * Installs the packed packages in a new app outside the workspace and checks
 * that it works there: no known vulnerabilities, a clean build, and components
 * that render with their styles in both production and dev.
 *
 * Run: pnpm build:ui && pnpm check:consumer <vite6|vite7|vite8|react18|next>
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
  react18: ['vite@8', '@vitejs/plugin-react@6'],
  next: ['next@16'],
};

const target = process.argv[2];
if (!Object.hasOwn(TARGETS, target ?? '')) {
  console.error(`Usage: pnpm check:consumer <${Object.keys(TARGETS).join('|')}>`);
  process.exit(1);
}
const isNext = target === 'next';
const react = target === 'react18' ? '18' : '19';

// No inline scripts or styles. The dev server needs both, so only production uses it.
const CSP = "default-src 'self'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'";

const packagesDir = fileURLToPath(new URL('../packages', import.meta.url));
const app = mkdtempSync(join(tmpdir(), `officina-${target}-`));

function run(command, args, cwd = app) {
  console.log(`$ ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function write(path, content) {
  mkdirSync(dirname(join(app, path)), { recursive: true });
  writeFileSync(join(app, path), content);
}

const EXAMPLE = `import { Button } from '@officina/ui/button';
import { A2UIRenderer, A2UI_CATALOG_ID, applyA2UIMessage } from '@officina/a2ui';
import { AIConversation } from '@officina/ai';
import { LineChart } from '@officina/charts';
import { DataTable, ExportToolbar } from '@officina/data-grid';
import { CodeEditor, Editor } from '@officina/editor';
import { ImageCropper } from '@officina/media';
import { Scheduler } from '@officina/scheduler';
import { Card, CardContent, CardHeader, CardTitle, Input, Modal, NumberInput, Tooltip } from '@officina/ui';
import { ar } from '@officina/ui/messages/ar';
import { de } from '@officina/ui/messages/de';
import { OfficinaProvider } from '@officina/ui/officina-provider';
import { tokens, tokenValues } from '@officina/ui/tokens';
import { useRef, useState } from 'react';

// Fails the type check when these entries lose their types.
export const translations: string[] = [ar.common.close, de.pagination.next];
export const accent: string = tokens['color-accent'] + tokenValues.dark['color-accent'];

export function Example() {
  const [open, setOpen] = useState(false);
  const [editors, setEditors] = useState(false);
  const [count, setCount] = useState<number | null>(1);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <Card>
      <CardHeader><CardTitle>Workspace</CardTitle></CardHeader>
      <CardContent>
        <Input placeholder="Email" />
        <Button onClick={() => setOpen(true)}>Invite member</Button>
        <NumberInput value={count} onChange={setCount} ariaLabel="Count" />
        <Button className="bg-host">Restyled</Button>
        <Tooltip content="Help"><button ref={trigger} onClick={() => { document.title = String(trigger.current?.tagName); }}>Read ref</button></Tooltip>
        <ExportToolbar data={[{ name: 'Ada' }]} filename="people" formats={['xlsx', 'pdf']} columns={[{ key: 'name', header: 'Name' }]} />
        <DataTable data={[{ name: 'Ada' }]} columns={[{ accessorKey: 'name', header: 'Name' }]} />
        <Button onClick={() => setEditors(true)}>Show editors</Button>
        {editors && <Editor value="<p>Rich text</p>" onChange={() => {}} />}
        {editors && <CodeEditor value="const answer = 42;" />}
        <ImageCropper src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" onCrop={() => {}} cropLabel="Crop photo" />
        <A2UIRenderer surfaces={applyA2UIMessage({}, { version: '1.0', createSurface: { surfaceId: 's', catalogId: A2UI_CATALOG_ID, components: [{ id: 'root', component: 'Text', text: 'From an agent' }] } })} onSurfacesChange={() => {}} onAction={() => {}} />
        <AIConversation messages={[{ id: '1', role: 'assistant', parts: [{ type: 'text', text: '**Hello** from the assistant' }] }]} onSend={() => {}} />
        <LineChart data={[{ month: 'Jan', sales: 1 }, { month: 'Feb', sales: 2 }]} xKey="month" series={[{ dataKey: 'sales' }]} />
        <OfficinaProvider messages={de}><span title={accent}>{translations}</span></OfficinaProvider>
        <Scheduler events={[]} onEventsChange={() => {}} />
        <Modal open={open} onClose={() => setOpen(false)} title="Invite"><p id="modal-text">Hello</p></Modal>
      </CardContent>
    </Card>
  );
}
`;
// Stands in for an app's own Tailwind, with a reset, a utility used to restyle a
// component, and unlayered rules that clash with common utility names.
const HOST_CSS = `
@layer theme, base, components, utilities;
@layer base { *, ::before, ::after { margin: 0; padding: 0; } button { background-color: transparent; } }
@layer utilities { .bg-host { background-color: rgb(1, 2, 3); } }
.flex, .inline-flex, .items-center, .text-sm, .rounded-md, .rounded-lg { padding: 99px; border-radius: 50px; }
`;
const officinaCss = ['@officina/ui/tokens.css', '@officina/ui/styles.css'];
// The load order must not matter, so the two kinds of app use opposite ones.
const STYLES = (isNext ? [...officinaCss, './host.css'] : ['./host.css', ...officinaCss])
  .map((path) => `import '${path}';\n`)
  .join('');

function writeApp() {
  // skipLibCheck is off so errors in our own declarations, or in types they
  // need but do not bring, fail the check.
  for (const [name, module, moduleResolution] of [
    ['bundler', 'esnext', 'bundler'],
    ['nodenext', 'nodenext', 'nodenext'],
  ]) {
    write(
      `types-${name}/tsconfig.json`,
      JSON.stringify({
        compilerOptions: {
          strict: true,
          noEmit: true,
          skipLibCheck: false,
          jsx: 'react-jsx',
          target: 'es2022',
          lib: ['es2023', 'dom', 'dom.iterable'],
          types: ['react', 'react-dom'],
          module,
          moduleResolution,
        },
        include: ['./*.tsx'],
      }),
    );
    write(`types-${name}/example.tsx`, EXAMPLE);
  }
  write('package.json', JSON.stringify({ name: 'consumer', private: true, type: 'module' }));
  write(isNext ? 'app/host.css' : 'src/host.css', HOST_CSS);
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
      `import react from '@vitejs/plugin-react';\nexport default { plugins: [react()], logLevel: 'warn', preview: { headers: { 'Content-Security-Policy': ${JSON.stringify(CSP)} } }, build: { chunkSizeWarningLimit: 1e6 } };\n`,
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
    // When it stops, Next sends telemetry from a process outside this group, which
    // writes to the app folder while it is being deleted.
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });
  const url = `http://127.0.0.1:${port}/`;
  const signal = (name) => {
    try {
      return process.kill(-child.pid, name);
    } catch {
      return false; // The whole group is gone.
    }
  };
  // Waits for the exit: a dev server still writes its cache while it shuts down,
  // which makes deleting the app folder fail.
  const stop = async () => {
    signal('SIGTERM');
    for (let i = 0; i < 100 && signal(0); i += 1) await new Promise((r) => setTimeout(r, 100));
    signal('SIGKILL');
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
  await stop();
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
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) errors.push(message.text());
  });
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
    const padding = await style(button, 'padding-left');
    assert.ok(padding !== '99px' && padding !== '0px', `Host classes do not leak in: ${padding}`);
    const restyled = page.getByRole('button', { name: 'Restyled' });
    assert.equal(
      await style(restyled, 'background-color'),
      'rgb(1, 2, 3)',
      'A class passed through className wins',
    );
    const input = page.getByPlaceholder('Email');
    assert.equal(await style(input, 'box-sizing'), 'border-box', 'Reset applies');

    // Both wrap CommonJS dependencies, which bundlers import in different ways.
    await page.locator('canvas').first().waitFor({ timeout: 15_000 });
    await page.locator('.rbc-calendar').waitFor({ timeout: 5000 });

    // From the packages not covered above; the editors come last.
    await page.getByRole('cell', { name: 'Ada' }).waitFor({ timeout: 5000 });
    const crop = page.getByRole('button', { name: 'Crop photo' });
    assert.equal(await style(crop, 'background-color'), 'rgb(79, 70, 229)', 'Shared styles');

    await page.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
    await page.waitForFunction(
      () => getComputedStyle(document.body).color === 'rgb(250, 250, 250)',
      undefined,
      { timeout: 5000 },
    );

    // On React 18 an element's ref is not in its props, so wrappers can lose it.
    await page.getByRole('button', { name: 'Read ref' }).click();
    assert.equal(await page.title(), 'BUTTON', 'Tooltip keeps the ref of its trigger');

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

    // Last, because Tiptap and CodeMirror insert <style> tags, which the strict
    // policy blocks. The editors must still render.
    await page.keyboard.press('Escape');
    await page.locator('#modal-text').waitFor({ state: 'detached', timeout: 5000 });
    await page.getByRole('button', { name: 'Show editors' }).click();
    await page.getByText('Rich text').waitFor({ timeout: 5000 });
    await page.locator('.cm-content').waitFor({ timeout: 5000 });
    console.log(`✓ ${target} ${mode}`);
  } finally {
    await page.close();
    await server.stop();
  }
}

/** Runs the installed MCP server and checks it describes the installed @officina/ui. */
async function checkMcp() {
  const version = JSON.parse(
    readFileSync(join(app, 'node_modules/@officina/ui/package.json'), 'utf8'),
  ).version;
  const server = spawn(join(app, 'node_modules/.bin/officina-mcp'), [], { cwd: app });
  let stdout = '';
  let stderr = '';
  server.stdout.on('data', (chunk) => (stdout += chunk));
  server.stderr.on('data', (chunk) => (stderr += chunk));
  const send = (message) =>
    server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
  const reply = async (id) => {
    for (let waited = 0; waited < 10_000; waited += 50) {
      const line = stdout.split('\n').find((l) => l.includes(`"id":${id}`));
      if (line) return JSON.parse(line);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`officina-mcp did not answer request ${id}. stderr: ${stderr}`);
  };
  try {
    send({
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'check', version: '1' },
      },
    });
    const init = await reply(1);
    assert.match(
      init.result.instructions,
      new RegExp(`@officina/ui ${version} installed in this project`),
    );
    send({ method: 'notifications/initialized' });
    send({
      id: 2,
      method: 'tools/call',
      params: { name: 'get_component', arguments: { name: 'Button' } },
    });
    const button = await reply(2);
    assert.match(
      button.result.content[0].text,
      /import \{ Button \} from '@officina\/ui\/button';/,
    );
    send({
      id: 3,
      method: 'tools/call',
      params: { name: 'check_usage', arguments: { code: EXAMPLE } },
    });
    const check = await reply(3);
    assert.match(
      check.result.content[0].text,
      /^(No problems|0 errors)/,
      check.result.content[0].text,
    );
    console.log(`✓ officina-mcp serves @officina/ui ${version}`);
  } finally {
    server.kill();
  }
}

let browser;
try {
  writeApp();
  for (const name of readdirSync(packagesDir)) {
    run('pnpm', ['pack', '--pack-destination', app], join(packagesDir, name));
  }
  const tarballs = readdirSync(app).filter((file) => file.endsWith('.tgz'));
  // Peers are left to npm on purpose: it must be able to resolve them itself.
  run('npm', [
    'install',
    '--no-fund',
    '--no-audit',
    ...tarballs.map((file) => `./${file}`),
    `react@${react}`,
    `react-dom@${react}`,
  ]);
  run('npm', ['audit', '--omit=dev', '--audit-level=high']);
  await checkMcp();
  run('npm', [
    'install',
    '-D',
    '--no-fund',
    '--no-audit',
    ...TARGETS[target],
    'typescript@5',
    `@types/react@${react}`,
    `@types/react-dom@${react}`,
    '@types/node@22',
  ]);
  if (!isNext) {
    for (const name of ['bundler', 'nodenext']) {
      run(join(app, 'node_modules/.bin/tsc'), ['-p', `types-${name}`]);
    }
  }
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
