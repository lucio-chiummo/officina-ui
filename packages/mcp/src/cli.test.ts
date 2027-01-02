import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));

it.each([
  [['--bogus'], "officina-mcp: Unknown option '--bogus'"],
  [['--project'], "officina-mcp: Option '--project <value>' argument missing"],
])('explains what is wrong with %j, and the usage', (args, problem) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
  });
  expect(status).toBe(1);
  expect(stdout).toBe('');
  const [first, empty, usage] = stderr.split('\n');
  expect([first, empty, usage]).toEqual([problem, '', 'Usage:']);
  expect(stderr).not.toContain('    at ');
});
