#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
/**
 * Starts the Officina UI MCP server over stdio.
 *
 *   officina-mcp [--project <dir>]
 *   officina-mcp skill [--project <dir>] [--dir <folder>]
 *
 * The server reads the agent data of the @officina/ui installed in the project
 * (the working directory by default). It never writes files or opens a network
 * connection. `skill` copies the Officina agent skill into the project.
 */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { loadData } from './data.js';
import { createServer } from './server.js';
import { installSkill } from './skill.js';

const USAGE = [
  'Usage:',
  '  officina-mcp [--project <dir>]                  Run the MCP server over stdio',
  '  officina-mcp skill [--project <dir>] [--dir <folder>]',
  '                                                  Copy the agent skill into <folder>',
  '                                                  (default: .claude/skills)',
  '',
].join('\n');

function readArguments() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        project: { type: 'string' },
        dir: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    });
  } catch (error) {
    // Node adds advice after the first sentence, about arguments this command does not take.
    const [problem] = (error as Error).message.split(/\.?\s*\n|\. /);
    process.stderr.write(`officina-mcp: ${problem}\n\n${USAGE}`);
    process.exit(1);
  }
}

const { values, positionals } = readArguments();

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  version: string;
};

if (values.help) {
  process.stdout.write(
    [
      USAGE,
      'Add the server to your agent, for example:',
      '  claude mcp add officina -- npx -y @officina/mcp',
      '',
    ].join('\n'),
  );
  process.exit(0);
}
if (values.version) {
  process.stdout.write(`${pkg.version}\n`);
  process.exit(0);
}

const project = values.project ?? process.cwd();

if (positionals[0] === 'skill') {
  const { path, version } = installSkill(project, values.dir);
  process.stdout.write(`Copied the Officina skill for @officina/ui ${version} to ${path}\n`);
  process.exit(0);
}
if (positionals.length > 0) {
  process.stderr.write(`Unknown command: ${positionals[0]}. Run officina-mcp --help.\n`);
  process.exit(1);
}

const loaded = loadData(project);
// stdout carries the protocol; notes go to stderr.
process.stderr.write(
  `officina-mcp ${pkg.version}: serving @officina/ui ${loaded.version} (${loaded.source === 'project' ? loaded.path : `bundled: ${loaded.reason}`})\n`,
);
await createServer(loaded, pkg.version).connect(new StdioServerTransport());
