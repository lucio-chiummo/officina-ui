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

it('leaves everything else alone', () => {
  const source = `import { Button } from '@officina/ui';\nimport '@officina/ui/styles.css';\nimport { Card } from '@officina/ui/card';\nimport { DataTable } from './table';\n`;
  expect(transform(source).code).toBe(source);
});

it('flags imports of the whole library for review', () => {
  expect(transform(`import * as UI from '@officina/ui';`).review).toBe(true);
  expect(transform(`import { Button } from '@officina/ui';`).review).toBe(false);
});
