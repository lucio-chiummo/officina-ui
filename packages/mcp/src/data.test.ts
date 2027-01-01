import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { loadData } from './data.js';
import { installSkill } from './skill.js';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A project with @officina/ui installed, optionally with agent data. */
function project(version: string, data?: object): string {
  const dir = mkdtempSync(join(tmpdir(), 'officina-mcp-'));
  dirs.push(dir);
  const ui = join(dir, 'node_modules/@officina/ui');
  mkdirSync(join(ui, 'agent'), { recursive: true });
  writeFileSync(join(ui, 'package.json'), JSON.stringify({ name: '@officina/ui', version }));
  if (data) writeFileSync(join(ui, 'agent/data.json'), JSON.stringify(data));
  writeFileSync(join(dir, 'package.json'), '{}');
  return dir;
}

const sample = {
  schema: 1,
  docsUrl: '',
  components: {},
  exports: {},
  inheritedProps: [],
  tokens: [],
  pages: {},
};

describe('loadData', () => {
  it("reads the project's installed version, also from a subfolder", () => {
    const dir = project('9.9.9', sample);
    const nested = join(dir, 'src/app');
    mkdirSync(nested, { recursive: true });
    const loaded = loadData(nested);
    expect(loaded).toMatchObject({ source: 'project', version: '9.9.9' });
    expect(loaded.data.components).toEqual({});
  });

  it('falls back to the bundled data for versions without agent data', () => {
    const loaded = loadData(project('0.3.0'));
    expect(loaded.source).toBe('bundled');
    expect(loaded.reason).toContain('older than the first version with agent data');
    expect(Object.keys(loaded.data.components).length).toBeGreaterThan(100);
  });

  it('falls back to the bundled data for an unknown data format', () => {
    const loaded = loadData(project('5.0.0', { ...sample, schema: 2 }));
    expect(loaded.source).toBe('bundled');
    expect(loaded.reason).toContain('update @officina/mcp');
  });

  it('falls back to the bundled data without an install', () => {
    const dir = mkdtempSync(join(tmpdir(), 'officina-mcp-'));
    dirs.push(dir);
    expect(loadData(dir)).toMatchObject({ source: 'bundled' });
  });
});

describe('installSkill', () => {
  it('copies the skill into the project', () => {
    const dir = mkdtempSync(join(tmpdir(), 'officina-mcp-'));
    dirs.push(dir);
    const { path } = installSkill(dir, '.agents/skills');
    expect(path).toBe(join(dir, '.agents/skills/officina-ui'));
    expect(existsSync(join(path, 'SKILL.md'))).toBe(true);
  });
});
