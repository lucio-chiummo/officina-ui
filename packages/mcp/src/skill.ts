import { cpSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { loadData } from './data.js';

/**
 * Copies the Officina skill of the installed @officina/ui (or the bundled one)
 * into `targetDir` inside the project, such as `.claude/skills`. Returns the
 * folder it wrote and the version it came from.
 */
export function installSkill(
  projectDir: string,
  targetDir = '.claude/skills',
): { path: string; version: string } {
  const loaded = loadData(projectDir);
  const source = join(dirname(loaded.path), 'skills/officina-ui');
  if (!existsSync(source)) {
    throw new Error(`@officina/ui ${loaded.version} has no agent skill to install.`);
  }
  const path = resolve(projectDir, targetDir, 'officina-ui');
  cpSync(source, path, { recursive: true });
  return { path, version: loaded.version };
}
