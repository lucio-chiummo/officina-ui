import { OfficinaProvider } from '@officina/ui/officina-provider';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DataGrid } from './DataGrid';
import { DataTable } from './DataTable';
import * as csv from './DataTable/csv';
import { exportRows, exportTable } from './export/types';
import { useFilters } from './Filters';
import { toQueryParams, type FilterFieldDef } from './filters-core';

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

const cells = (index = 0) =>
  screen
    .getAllByRole('row')
    .filter((row) => within(row).queryAllByRole('cell').length > 0)
    .map((row) => within(row).getAllByRole('cell')[index]?.textContent);

type Item = { value: unknown };
const tables = [
  ['DataTable', DataTable],
  ['DataGrid', DataGrid],
] as const;

describe.each(tables)('%s', (_name, Table) => {
  const sorted = async (values: unknown[], clicks = 1, locale = 'en') => {
    const { unmount } = render(
      <OfficinaProvider locale={locale}>
        <Table<Item>
          data={values.map((value) => ({ value }))}
          columns={[
            {
              header: 'Value',
              accessorKey: 'value',
              sortDescFirst: false,
              cell: ({ getValue }) => String(getValue()),
            },
          ]}
        />
      </OfficinaProvider>,
    );
    for (let i = 0; i < clicks; i += 1) {
      await userEvent.click(screen.getByRole('button', { name: /Value/ }));
    }
    const result = cells();
    unmount();
    return result;
  };

  it('sorts short tables as people read them', async () => {
    expect(await sorted(['Zebra', 'apple', 'Öl', 'item 10', 'item 9'], 1, 'de')).toEqual([
      'apple',
      'item 9',
      'item 10',
      'Öl',
      'Zebra',
    ]);
    expect(await sorted(['10', '9', '100'])).toEqual(['9', '10', '100']);
  });

  it('keeps cells without a value together at one end', async () => {
    const values = [5, null, -3, undefined, NaN, 2];
    expect((await sorted(values)).slice(0, 3)).toEqual(['-3', '2', '5']);
    expect((await sorted(values, 2)).slice(3)).toEqual(['5', '2', '-3']);
  });

  it('searches a column whose first cell is empty', () => {
    render(
      <Table
        data={[{ name: 'Ada' }, { name: 'Alan', city: 'London' }] as { name: string }[]}
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'City', accessorKey: 'city' },
        ]}
        globalFilter="lond"
      />,
    );
    expect(cells()).toEqual(['Alan']);
  });

  it('follows another page size', () => {
    const table = (pageSize: number) => (
      <Table
        data={[1, 2, 3, 4, 5].map((id) => ({ id }))}
        columns={[{ header: 'Id', accessorKey: 'id' }]}
        pageSize={pageSize}
      />
    );
    const { rerender } = render(table(2));
    expect(cells()).toEqual(['1', '2']);
    rerender(table(4));
    expect(cells()).toEqual(['1', '2', '3', '4']);
  });

  it('puts the header of a group over all its columns', () => {
    render(
      <Table
        data={[{ id: 1, first: 'Ada', last: 'Lovelace' }]}
        columns={[
          { header: 'Id', accessorKey: 'id' },
          {
            header: 'Name',
            columns: [
              { header: 'First', accessorKey: 'first' },
              { header: 'Last', accessorKey: 'last' },
            ],
          },
        ]}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('colspan', '2');
  });

  it('reports the server query once for each query, though fields and callback are new', async () => {
    const report = vi.fn<(query: string) => void>();
    function App() {
      const [, setQuery] = useState(new URLSearchParams());
      return (
        <Table
          data={[{ name: 'Ada' }]}
          columns={[{ header: 'Name', accessorKey: 'name' }]}
          filters={{
            mode: 'server',
            fields: [{ id: 'name', label: 'Name', type: 'string' }],
            onServerQueryChange: (next) => {
              report(next.toString());
              // Without the limit, the old code never came to an end.
              if (report.mock.calls.length < 20) setQuery(next);
            },
          }}
        />
      );
    }
    render(<App />);
    expect(report.mock.calls).toEqual([['']]);
    await userEvent.click(screen.getByRole('button', { name: 'Add filter' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Name' }),
    );
    // The filter has no value yet: the query is the same.
    expect(report).toHaveBeenCalledTimes(1);
    fireEvent.change(await screen.findByRole('textbox', { name: /Name/ }), {
      target: { value: 'Ada' },
    });
    expect(report.mock.calls).toEqual([[''], ['name__contains=Ada']]);
  });
});

it('useFilters reports a change once when the fields are written in the component', async () => {
  const onChange = vi.fn();
  function App() {
    const [, setCount] = useState(0);
    useFilters({
      mode: 'client',
      fields: [{ id: 'name', label: 'Name', type: 'string' }],
      onChange: () => {
        onChange();
        if (onChange.mock.calls.length < 20) setCount((count) => count + 1);
      },
    });
    return null;
  }
  render(<App />);
  await act(async () => {});
  expect(onChange).toHaveBeenCalledTimes(1);
});

type Person = { id: number; name: string };
const people: Person[] = [
  { id: 1, name: 'Ada' },
  { id: 2, name: 'Alan' },
];
const added = [{ id: 3, name: 'New' }, ...people];

describe('DataGrid edits while rows are added', () => {
  const grid = (data: Person[], onCellChange: () => void, hasIds: boolean) => (
    <DataGrid
      data={data}
      columns={[{ header: 'Name', accessorKey: 'name' }]}
      editableColumns={['name']}
      onCellChange={onCellChange}
      {...(hasIds ? { getRowId: (row: Person) => String(row.id) } : {})}
    />
  );

  it.each([true, false])('writes to the row that was opened (getRowId: %s)', async (hasIds) => {
    const onCellChange = vi.fn();
    const { rerender } = render(grid(people, onCellChange, hasIds));
    await userEvent.dblClick(screen.getByText('Ada'));
    await userEvent.type(screen.getByRole('textbox'), '!');
    rerender(grid(added, onCellChange, hasIds));
    if (hasIds) expect(cells()).toEqual(['New', '', 'Alan']);
    await userEvent.type(screen.getByRole('textbox'), '{Enter}');
    expect(onCellChange.mock.calls).toEqual([[1, 'name', 'Ada!']]);
  });

  it('writes nothing when the field was left as it was', async () => {
    const onCellChange = vi.fn();
    const { rerender } = render(grid(people, onCellChange, false));
    await userEvent.dblClick(screen.getByText('Ada'));
    rerender(grid(added, onCellChange, false));
    await userEvent.tab();
    expect(onCellChange).not.toHaveBeenCalled();
  });
});

it('DataGrid edits a column with a nested accessorKey', async () => {
  const onCellChange = vi.fn();
  render(
    <DataGrid
      data={[{ owner: { name: 'Ada' } }]}
      columns={[{ header: 'Owner', accessorKey: 'owner.name' }]}
      editableColumns={['owner.name']}
      onCellChange={onCellChange}
    />,
  );
  await userEvent.dblClick(screen.getByText('Ada'));
  await userEvent.type(screen.getByRole('textbox'), '!{Enter}');
  expect(onCellChange).toHaveBeenCalledWith(0, 'owner.name', 'Ada!');
});

it.each(['all', 'selected'] as const)(
  'exports %s rows in the order of the table',
  async (scope) => {
    const download = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => {});
    render(
      <DataTable
        data={[3, 1, 2].map((id) => ({ id }))}
        columns={[{ header: 'Id', accessorKey: 'id', sortDescFirst: false }]}
        enableRowSelection
        pageSize={2}
        exportable={{ formats: ['csv'], scope }}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /^Id/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /all/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('checkbox', { name: /all/i }));
    await userEvent.click(screen.getByRole('button', { name: /export/i }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'CSV' }));
    await waitFor(() => expect(download).toHaveBeenCalledWith('data.csv', 'Id\n1\n2\n3'));
  },
);

it('exports dates without quotation marks, and an invalid one as an empty cell', () => {
  const rows = [{ at: new Date('2026-03-02T10:00:00Z') }, { at: new Date('') }];
  const iso = '2026-03-02T10:00:00.000Z';
  expect(csv.toCsv(rows, ['at'])).toBe(`at\n${iso}\n`);
  expect(exportTable(rows, [{ key: 'at' }])).toEqual([['at'], [iso], ['']]);
  expect(exportRows(rows, [{ key: 'at' }])).toEqual([{ at: iso }, { at: '' }]);
  expect(csv.toCsv([{ at: [new Date('')] }], ['at'])).toBe('at\n[null]');
});

it('exports very small negative numbers as numbers', () => {
  expect(csv.toCsv([{ n: -1e-7 }, { n: '-1+cmd' }], ['n'])).toBe("n\n-1e-7\n'-1+cmd");
});

it('asks a GraphQL server for empty and filled fields', () => {
  const fields: FilterFieldDef[] = [{ id: 'name', label: 'Name', type: 'string' }];
  const where = (op: 'isEmpty' | 'isNotEmpty') =>
    toQueryParams(
      {
        root: {
          id: 'r',
          combinator: 'AND',
          conditions: [{ id: '1', field: 'name', op, value: undefined }],
        },
      },
      fields,
      'graphql-where',
    ).get('where');
  expect(where('isEmpty')).toBe('{"_and":[{"name":{"isEmpty":true}}]}');
  expect(where('isNotEmpty')).toBe('{"_and":[{"name":{"isNotEmpty":true}}]}');
});
