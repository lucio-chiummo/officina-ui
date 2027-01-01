/**
 * Plays the part of Claude or ChatGPT for examples/mcp-app: calls its tool over
 * MCP, shows the app in a sandboxed frame that may not load anything, and checks
 * that it takes the host's theme and can refund an order.
 *
 * Run: pnpm build:ui && pnpm check:mcp-app
 * Set CHROMIUM_PATH to use a specific browser instead of installed Chrome.
 * Set SCREENSHOTS to a folder to keep pictures of the app.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../examples/mcp-app/', import.meta.url));
const load = (name) => import(pathToFileURL(createRequire(join(root, 'server.ts')).resolve(name)));

// The strictest policy of the MCP Apps specification, for apps that ask for nothing.
const CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:";
const light = {
  '--color-background-primary': 'rgb(250, 249, 245)',
  '--color-background-secondary': 'rgb(240, 238, 230)',
  '--color-background-tertiary': 'rgb(232, 230, 220)',
  '--color-text-primary': 'rgb(20, 20, 19)',
  '--color-text-secondary': 'rgb(61, 61, 58)',
  '--color-border-tertiary': 'rgb(220, 216, 205)',
  '--border-radius-md': '11px',
  '--font-sans': 'Georgia, serif',
};
const dark = {
  '--color-background-primary': 'rgb(48, 48, 46)',
  '--color-background-secondary': 'rgb(38, 38, 36)',
  '--color-background-tertiary': 'rgb(31, 30, 29)',
  '--color-text-primary': 'rgb(250, 249, 245)',
  '--color-text-secondary': 'rgb(194, 192, 182)',
  '--color-border-tertiary': 'rgb(74, 74, 71)',
};

// The page around the app. Tool calls go through this script to the MCP server.
const HOST = `
import { AppBridge, PostMessageTransport } from '@modelcontextprotocol/ext-apps/app-bridge';
window.contexts = [];
window.show = async ({ html, result, styles }) => {
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts';
  frame.style = 'width: 640px; border: 0';
  document.body.append(frame);
  const bridge = new AppBridge(null, { name: 'check', version: '1' },
    { serverTools: {}, updateModelContext: { text: {} } },
    { hostContext: { theme: 'light', locale: 'de-DE', styles: { variables: styles } } });
  window.bridge = bridge;
  bridge.oncalltool = (params) => window.callTool(params);
  bridge.onupdatemodelcontext = async (params) => { window.contexts.push(params); return {}; };
  bridge.addEventListener('sizechange', ({ height }) => { frame.style.height = height + 'px'; });
  bridge.addEventListener('initialized', () => {
    bridge.sendToolInput({ arguments: {} });
    bridge.sendToolResult(result);
  });
  await bridge.connect(new PostMessageTransport(frame.contentWindow, frame.contentWindow));
  frame.srcdoc = html;
};
window.ready = true;
`;

const vite = await load('vite');
const { Client, StreamableHTTPClientTransport } = await load('@modelcontextprotocol/client');

execFileSync('pnpm', ['typecheck'], { cwd: root, stdio: 'inherit' });
execFileSync('pnpm', ['build'], { cwd: root, stdio: 'inherit' });

// Inside the example, so that its dependencies can be found.
const temp = mkdtempSync(join(root, 'node_modules/.check-'));
const port = 3917;
const url = `http://127.0.0.1:${port}/mcp`;
const server = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const hostPage = createServer((request, response) => {
  response.setHeader('content-type', 'text/html');
  response.end('<!doctype html><title>Host</title><body></body>');
});
let browser;

try {
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('exit', () => reject(new Error('The MCP server did not start.')));
  });
  const post = (headers) =>
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: '{}',
    });
  assert.equal((await post({ origin: 'https://evil.example' })).status, 403, 'Foreign origin');

  const client = new Client({ name: 'check', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL(url)));
  const { tools } = await client.listTools();
  const ui = (name) => tools.find((tool) => tool.name === name)?._meta?.ui;
  assert.deepEqual(ui('refund_order').visibility, ['app'], 'The model cannot refund');
  const { contents } = await client.readResource({ uri: ui('show_orders').resourceUri });
  assert.equal(contents[0].mimeType, 'text/html;profile=mcp-app');
  const html = contents[0].text.replace(
    '<head>',
    `<head><meta http-equiv="Content-Security-Policy" content="${CSP}">`,
  );

  writeFileSync(join(temp, 'host.js'), HOST);
  const built = await vite.build({
    root: temp,
    configFile: false,
    logLevel: 'warn',
    build: {
      write: false,
      lib: { entry: join(temp, 'host.js'), formats: ['iife'], name: 'host' },
    },
  });
  const hostScript = [built].flat()[0].output[0].code;

  await new Promise((resolve) => hostPage.listen(0, '127.0.0.1', resolve));
  const executablePath = process.env.CHROMIUM_PATH;
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.exposeFunction('callTool', (params) =>
    client.callTool({ name: params.name, arguments: params.arguments }),
  );
  await page.goto(`http://127.0.0.1:${hostPage.address().port}/`);
  await page.addScriptTag({ content: hostScript });
  await page.waitForFunction(() => window.ready);
  const result = await client.callTool({ name: 'show_orders', arguments: {} });
  await page.evaluate((options) => window.show(options), { html, result, styles: light });

  const app = page.frameLocator('iframe');
  // Polled, because colors change with a transition.
  const hasStyle = async (locator, property, expected) => {
    let actual;
    for (let i = 0; i < 40 && actual !== expected; i += 1) {
      if (i > 0) await page.waitForTimeout(50);
      actual = await locator.evaluate(
        (el, p) => getComputedStyle(el).getPropertyValue(p),
        property,
      );
    }
    assert.equal(actual, expected, property);
  };
  const picture = async (name) => {
    if (process.env.SCREENSHOTS)
      await page.locator('iframe').screenshot({ path: join(process.env.SCREENSHOTS, name) });
  };

  const row = app.getByRole('row', { name: /1042/ });
  await row.getByText('42,00 €').waitFor({ timeout: 15_000 });
  assert.equal(await app.locator('html').getAttribute('lang'), 'de-DE');
  await hasStyle(app.locator('body'), 'background-color', 'rgb(250, 249, 245)');
  await hasStyle(app.locator('body'), 'font-family', 'Georgia, serif');
  const ask = row.getByRole('button', { name: 'Refund…' });
  await hasStyle(ask, 'border-radius', '11px');
  await picture('light.png');

  await page.evaluate(
    (variables) => window.bridge.sendHostContextChange({ theme: 'dark', styles: { variables } }),
    dark,
  );
  await app.locator('html[data-theme=dark]').waitFor({ timeout: 5000 });
  await hasStyle(app.locator('body'), 'background-color', 'rgb(48, 48, 46)');
  await hasStyle(row, 'color', 'rgb(250, 249, 245)');

  await ask.click();
  await picture('dark.png');
  await row.getByRole('button', { name: /^Refund 42/ }).click();
  await row.getByText('Refunded').waitFor({ timeout: 5000 });
  await page.waitForFunction(() => window.contexts.length > 0, undefined, { timeout: 5000 });
  const [context] = await page.evaluate(() => window.contexts);
  assert.match(context.content[0].text, /#1042/, 'The model learns about the refund');

  // The frame has the height of the app, so nothing is cut off.
  const { client: visible, scroll } = await app
    .locator('html')
    .evaluate((el) => ({ client: el.clientHeight, scroll: el.scrollHeight }));
  assert.ok(scroll <= visible + 1, `The app is ${scroll}px high in a frame of ${visible}px`);
  assert.deepEqual(errors, [], 'Page errors');
  await client.close();
  console.log('✓ MCP app');
} finally {
  await browser?.close();
  hostPage.close();
  server.kill();
  rmSync(temp, { recursive: true, force: true });
}
