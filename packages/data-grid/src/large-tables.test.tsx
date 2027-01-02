import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DataGrid } from './DataGrid';
import { DataTable } from './DataTable';
import { toUrl } from './filters-core';

const exported = vi.hoisted((): { data: unknown[][] } => ({ data: [] }));
vi.mock('./DataTable/ExportToolbar', () => ({
  ExportToolbar: ({ data }: { data: unknown[] }) => {
    exported.data.push(data);
    return null;
  },
}));

type Row = { name: string };
const rows: Row[] = ['Cleo', 'Ada', 'Dan', 'Bob', 'Eva'].map((name) => ({ name }));

beforeEach(() => {
  exported.data = [];
});
afterEach(() => window.history.replaceState(null, '', '/'));

describe.each([
  ['DataTable', DataTable],
  ['DataGrid', DataGrid],
] as const)('%s', (_name, Table) => {
  it('does not sort again when the app renders with the same rows', async () => {
    const state = {
      root: {
        id: 'r',
        combinator: 'AND' as const,
        conditions: [{ id: 'c', field: 'name', op: 'contains' as const, value: 'a' }],
      },
    };
    window.history.replaceState(null, '', `/?f=${toUrl(state)}`);
    const compare = vi.fn((a: { original: Row }, b: { original: Row }) =>
      a.original.name < b.original.name ? -1 : 1,
    );
    const table = (data: Row[]) => (
      <Table
        data={data}
        columns={[{ header: 'Name', accessorKey: 'name', sortingFn: compare }]}
        // New in each render, as when an app writes them in its component.
        filters={{
          mode: 'client',
          urlKey: 'f',
          fields: [{ id: 'name', label: 'Name', type: 'string' }],
        }}
      />
    );
    const { rerender } = render(table(rows));
    await userEvent.click(screen.getByRole('button', { name: /^Name/ }));
    expect(compare).toHaveBeenCalled();
    compare.mockClear();
    rerender(table(rows));
    expect(compare).not.toHaveBeenCalled();
    // But it does for another row.
    rerender(table([...rows, { name: 'Zara' }]));
    expect(compare).toHaveBeenCalled();
    expect(screen.getByRole('cell', { name: 'Zara' })).toBeInTheDocument();
  });

  it('tells a screen reader about results and pages', async () => {
    const table = (globalFilter: string) => (
      <Table
        data={rows}
        columns={[{ header: 'Name', accessorKey: 'name' }]}
        globalFilter={globalFilter}
        pageSize={2}
      />
    );
    const { rerender } = render(table(''));
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    rerender(table('a'));
    expect(status).toHaveTextContent('3 rows');
    rerender(table('ada'));
    expect(status).toHaveTextContent('1 row');
    rerender(table(''));
    expect(status).toBeEmptyDOMElement();
    const page = screen.getByText('Page 1 of 3');
    expect(page).toHaveAttribute('aria-live', 'polite');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(page).toHaveTextContent('Page 2 of 3');
  });
});

it('puts the rows to export in order once, not for every checkbox', async () => {
  render(
    <DataTable
      data={rows}
      columns={[{ header: 'Name', accessorKey: 'name', sortDescFirst: false }]}
      enableRowSelection
      exportable={{ scope: 'all' }}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: /^Name/ }));
  const before = exported.data.at(-1);
  expect(before).toEqual(['Ada', 'Bob', 'Cleo', 'Dan', 'Eva'].map((name) => ({ name })));
  const renders = exported.data.length;
  await userEvent.click(screen.getAllByRole('checkbox')[1]);
  expect(exported.data.length).toBeGreaterThan(renders);
  expect(exported.data.at(-1)).toBe(before);
});

it('exports the chosen rows in order, and last those that the search hides', async () => {
  const table = (globalFilter: string) => (
    <DataTable
      data={rows}
      columns={[{ header: 'Name', accessorKey: 'name', sortDescFirst: false }]}
      enableRowSelection
      globalFilter={globalFilter}
      exportable={{ scope: 'selected' }}
    />
  );
  const { rerender } = render(table(''));
  await userEvent.click(screen.getByRole('button', { name: /^Name/ }));
  await userEvent.click(screen.getByRole('checkbox', { name: /all/i }));
  act(() => rerender(table('a')));
  expect(exported.data.at(-1)).toEqual(
    ['Ada', 'Dan', 'Eva', 'Cleo', 'Bob'].map((name) => ({ name })),
  );
});
