/**
 * Phase 1 exit test for agents: a coding agent builds each screen in
 * prompts.json with Officina, once without help and once with @officina/mcp and
 * the Officina skill. Each screen is scored on whether it compiles (tsc, strict)
 * and whether it uses only real components and props (check_usage, no errors).
 *
 * Run: pnpm build:ui && node evals/agents/run.mjs [--model sonnet] [--only 1,2] [--jobs 4]
 * Needs the `claude` CLI, signed in. Writes evals/agents/results/<date>.json and .md.
 */
import { execFile, execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';

const run = promisify(execFile);
const here = fileURLToPath(new URL('.', import.meta.url));
const packagesDir = fileURLToPath(new URL('../../packages', import.meta.url));

const { values } = parseArgs({
  options: {
    model: { type: 'string', default: 'sonnet' },
    only: { type: 'string' },
    jobs: { type: 'string', default: '4' },
    keep: { type: 'boolean', default: false },
  },
});

const prompts = JSON.parse(readFileSync(join(here, 'prompts.json'), 'utf8'));
const selected = values.only
  ? values.only.split(',').map((n) => Number(n) - 1)
  : prompts.map((_, i) => i);
const CONDITIONS = ['baseline', 'mcp'];

const TASK = (prompt) =>
  [
    'This React + TypeScript project has Officina UI installed (@officina/ui and its packages).',
    `Build this screen with Officina UI components: ${prompt}`,
    'Write it to src/Screen.tsx as a single file that exports a component named Screen.',
    'Use only packages already installed. Do not run commands.',
  ].join(' ');

// ── A project with the packed packages installed, shared by every run ────────

const base = mkdtempSync(join(tmpdir(), 'officina-eval-'));
console.log(`Base project: ${base}`);
for (const name of readdirSync(packagesDir)) {
  execFileSync('pnpm', ['pack', '--pack-destination', base], {
    cwd: join(packagesDir, name),
    stdio: 'ignore',
  });
}
writeFileSync(
  join(base, 'package.json'),
  JSON.stringify({ name: 'eval', private: true, type: 'module' }),
);
execFileSync(
  'npm',
  [
    'install',
    '--no-fund',
    '--no-audit',
    ...readdirSync(base)
      .filter((f) => f.endsWith('.tgz'))
      .map((f) => `./${f}`),
    'react@19',
    'react-dom@19',
    '@tanstack/react-table@8',
    'typescript@5',
    '@types/react@19',
    '@types/react-dom@19',
  ],
  { cwd: base, stdio: 'ignore' },
);

const TSCONFIG = {
  compilerOptions: {
    target: 'ES2022',
    module: 'ESNext',
    moduleResolution: 'Bundler',
    jsx: 'react-jsx',
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
    types: [],
  },
  include: ['src'],
};

const { checkUsage, loadData } = await import(
  join(base, 'node_modules/@officina/mcp/dist/index.js')
);

/** A fresh project folder for one run, sharing the base install. */
function workspace(condition, index) {
  const dir = join(base, 'runs', `${index + 1}-${condition}`);
  mkdirSync(join(dir, 'src'), { recursive: true });
  symlinkSync(join(base, 'node_modules'), join(dir, 'node_modules'), 'dir');
  writeFileSync(join(dir, 'package.json'), readFileSync(join(base, 'package.json')));
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify(TSCONFIG, null, 2));
  const args = [
    '-p',
    '--model',
    values.model,
    '--output-format',
    'json',
    '--no-session-persistence',
    // Same setup for both: no user settings, plugins or MCP servers.
    '--setting-sources',
    'project',
    '--strict-mcp-config',
    '--permission-mode',
    'acceptEdits',
    // `=`: these options take several values and would swallow the prompt.
    '--disallowedTools=Bash',
  ];
  if (condition === 'mcp') {
    cpSync(
      join(base, 'node_modules/@officina/ui/agent/skills/officina-ui'),
      join(dir, '.claude/skills/officina-ui'),
      { recursive: true },
    );
    const config = {
      mcpServers: {
        officina: {
          command: 'node',
          args: [join(base, 'node_modules/@officina/mcp/dist/cli.js'), '--project', dir],
        },
      },
    };
    writeFileSync(join(dir, 'mcp.json'), JSON.stringify(config));
    args.push(`--mcp-config=${join(dir, 'mcp.json')}`, '--allowedTools=mcp__officina');
  }
  return { dir, args };
}

async function score(condition, index) {
  const { dir, args } = workspace(condition, index);
  const started = Date.now();
  let cost = null;
  let agentError = null;
  try {
    const { stdout } = await run('claude', [...args, TASK(prompts[index])], {
      cwd: dir,
      timeout: 15 * 60_000,
      maxBuffer: 64 * 1024 * 1024,
    });
    const result = JSON.parse(stdout);
    cost = result.total_cost_usd ?? null;
    if (result.is_error) agentError = String(result.result).slice(0, 300);
  } catch (error) {
    agentError = `${error.stderr || error.stdout || error.message}`.slice(-300);
  }
  const file = join(dir, 'src/Screen.tsx');
  const written = existsSync(file);
  let typeErrors = null;
  let usageErrors = null;
  if (written) {
    try {
      await run(join(base, 'node_modules/.bin/tsc'), ['-p', '.'], { cwd: dir });
      typeErrors = [];
    } catch (error) {
      typeErrors = String(error.stdout)
        .split('\n')
        .filter((line) => line.includes('error TS'));
    }
    usageErrors = checkUsage(loadData(dir).data, readFileSync(file, 'utf8'))
      .filter((issue) => issue.severity === 'error')
      .map((issue) => `${issue.line ?? ''}: ${issue.message}`);
  }
  const outcome = {
    prompt: index + 1,
    condition,
    written,
    compiles: written && typeErrors.length === 0,
    realProps: written && usageErrors.length === 0,
    typeErrors,
    usageErrors,
    seconds: Math.round((Date.now() - started) / 1000),
    cost,
    agentError,
  };
  console.log(
    `${String(index + 1).padStart(2)} ${condition.padEnd(8)} ${outcome.compiles ? 'compiles' : 'FAILS   '} ${outcome.realProps ? 'real-props' : 'BAD-PROPS '} ${outcome.seconds}s`,
  );
  return outcome;
}

const queue = selected.flatMap((index) => CONDITIONS.map((condition) => [condition, index]));
const results = [];
await Promise.all(
  Array.from({ length: Number(values.jobs) }, async () => {
    while (queue.length > 0) {
      const [condition, index] = queue.shift();
      results.push(await score(condition, index));
    }
  }),
);
results.sort((a, b) => a.prompt - b.prompt || a.condition.localeCompare(b.condition));

// ── Report ────────────────────────────────────────────────────────────────────

const version = JSON.parse(
  readFileSync(join(base, 'node_modules/@officina/ui/package.json'), 'utf8'),
).version;
const summary = CONDITIONS.map((condition) => {
  const rows = results.filter((r) => r.condition === condition);
  const count = (key) => rows.filter((r) => r[key]).length;
  const cost = rows.reduce((sum, r) => sum + (r.cost ?? 0), 0);
  return {
    condition,
    runs: rows.length,
    compiles: count('compiles'),
    realProps: count('realProps'),
    both: rows.filter((r) => r.compiles && r.realProps).length,
    cost: Math.round(cost * 100) / 100,
  };
});

const date = new Date().toISOString().slice(0, 10);
const outDir = join(here, 'results');
mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, `${date}.json`),
  `${JSON.stringify({ date, model: values.model, officinaUi: version, summary, results }, null, 2)}\n`,
);
const pct = (n, of) => `${n}/${of} (${Math.round((n / of) * 100)}%)`;
writeFileSync(
  join(outDir, `${date}.md`),
  [
    `# Agent eval, ${date}`,
    '',
    `Model: \`${values.model}\`. @officina/ui ${version}. ${selected.length} prompts from prompts.json.`,
    '',
    '| Condition | Compiles | Only real props | Both | Cost (USD) |',
    '| --- | --- | --- | --- | --- |',
    ...summary.map(
      (s) =>
        `| ${s.condition === 'mcp' ? 'With MCP server and skill' : 'Without help'} | ${pct(s.compiles, s.runs)} | ${pct(s.realProps, s.runs)} | ${pct(s.both, s.runs)} | ${s.cost} |`,
    ),
    '',
    '"Compiles" is `tsc --strict` with no errors. "Only real props" is `check_usage` with no errors.',
    '',
    '## Failures',
    '',
    ...results
      .filter((r) => !r.compiles || !r.realProps)
      .map(
        (r) =>
          `- ${r.prompt} ${r.condition}: ${r.written ? [...(r.typeErrors ?? []).slice(0, 3), ...(r.usageErrors ?? []).slice(0, 3)].join('; ') : `no file written${r.agentError ? ` (${r.agentError})` : ''}`}`,
      ),
    '',
  ].join('\n'),
);
console.log(summary);
if (!values.keep) rmSync(base, { recursive: true, force: true });
