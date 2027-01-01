import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

import { transform } from '../codemods/split-packages.mjs';

it('splits a mixed import and keeps types and aliases', () => {
  const { code, packages } = transform(
    `import { Button, type DataTableProps, DataTable as Grid, LineChart } from '@officina/ui';\n`,
  );
  expect(code).toBe(
    [
      `import { Button } from '@officina/ui';`,
      `import { type DataTableProps, DataTable as Grid } from '@officina/data-grid';`,
      `import { LineChart } from '@officina/charts';`,
      '',
    ].join('\n'),
  );
  expect([...packages]).toEqual(['@officina/data-grid', '@officina/charts']);
});

it('drops the @officina/ui import when nothing in it stays', () => {
  expect(transform(`import type {\n  SchedulerEvent,\n} from "@officina/ui"\n`).code).toBe(
    `import type { SchedulerEvent } from "@officina/scheduler"\n`,
  );
});

it('rewrites entry points, dynamic imports, mocks and re-exports', () => {
  expect(
    transform(
      `const T = lazy(() => import('@officina/ui/data-table'));\nvi.mock('@officina/ui/chart');\nexport { Player } from '@officina/ui';`,
    ).code,
  ).toBe(
    `const T = lazy(() => import('@officina/data-grid'));\nvi.mock('@officina/charts');\nexport { Player } from '@officina/media';`,
  );
});

it('keeps line comments from swallowing code', () => {
  const { code } = transform(
    `import {\n  Button,\n  // the main table\n  DataTable,\n} from '@officina/ui';`,
  );
  expect(code).toContain(`{\n  // the main table\n  DataTable,\n} from '@officina/data-grid'`);
});

it('reads past commas and braces in comments', () => {
  const { code } = transform(
    `import {\n  Button,\n  // it's {odd}, and long\n  LineChart,\n} from '@officina/ui';`,
  );
  expect(code).toBe(
    `import { Button } from '@officina/ui';\nimport {\n  // it's {odd}, and long\n  LineChart,\n} from '@officina/charts';`,
  );
});

it('keeps a comment at the end of a line with the name before it', () => {
  const { code } = transform(
    `import {\n  Button, // main, primary\n  DataTable, // the grid\n} from '@officina/ui';`,
  );
  expect(code).toBe(
    `import {\n  // main, primary\n  Button,\n} from '@officina/ui';\nimport {\n  // the grid\n  DataTable,\n} from '@officina/data-grid';`,
  );
  expect(transform(`import {\n  Editor, // rich text\n} from '@officina/ui';`).code).not.toContain(
    `'@officina/ui'`,
  );
});

it('tells you to upgrade @officina/ui together with the new packages', () => {
  const dir = mkdtempSync(join(tmpdir(), 'officina-codemod-'));
  try {
    const file = join(dir, 'app.tsx');
    writeFileSync(file, `import { LineChart } from '@officina/ui';\n`);
    const output = execFileSync(process.execPath, [resolve('codemods/split-packages.mjs'), dir], {
      encoding: 'utf8',
    });
    expect(output).toContain('Install: @officina/ui@latest @officina/charts@latest');
    expect(readFileSync(file, 'utf8')).toBe(`import { LineChart } from '@officina/charts';\n`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('leaves everything else alone', () => {
  const source = `import { Button } from '@officina/ui';\nimport '@officina/ui/styles.css';\nimport { Card } from '@officina/ui/card';\nimport { DataTable } from './table';\n`;
  expect(transform(source).code).toBe(source);
});

it('flags imports of the whole library for review', () => {
  expect(transform(`import * as UI from '@officina/ui';`).review).toBe(true);
  expect(transform(`import { Button } from '@officina/ui';`).review).toBe(false);
});
