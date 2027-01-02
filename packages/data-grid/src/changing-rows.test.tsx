import type { ColumnDef } from '@tanstack/react-table';

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { DataGrid } from './DataGrid';
import { DataTable } from './DataTable';
import * as csv from './DataTable/csv';
import { SavedViews } from './Filters';
import { toUrl } from './filters-core';

type Row = { id: string; name: string; size: number | null };
const rows: Row[] = ['Ada', 'Bob', 'Cleo', 'Dan'].map((name, size) => ({
  id: name[0],
  name,
  size,
}));
const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'size', header: 'Size' },
];
const filters = {
  mode: 'client' as const,
  urlKey: 'f',
  fields: [{ id: 'name', label: 'Name', type: 'string' as const }],
};

/** Filters as the back button does: through the address. */
function filterByName(value: string) {
  const state = {
    root: {
      id: 'r',
      combinator: 'AND' as const,
      conditions: [{ id: 'c', field: 'name', op: 'contains' as const, value }],
    },
  };
  window.history.replaceState({ router: 1 }, '', `/?f=${toUrl(state)}`);
  act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
}
const checked = () =>
  screen
    .getAllByRole('row')
    .filter((row) => row.querySelector<HTMLInputElement>('td input')?.checked)
    .map((row) => row.textContent);

afterEach(() => {
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
});

it('keeps the chosen rows when a filter moves the others up', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <DataTable
      data={rows}
      columns={columns}
      filters={filters}
      enableRowSelection
      onRowSelectionChange={onChange}
    />,
  );
  await user.click(screen.getAllByRole('checkbox')[1]);
  expect(onChange).toHaveBeenLastCalledWith([rows[0]]);
  expect(screen.getByRole('checkbox', { name: /all/i })).toBePartiallyChecked();

  filterByName('Cleo');
  expect(screen.getAllByRole('row')).toHaveLength(2);
  expect(checked()).toEqual([]);
  await user.click(screen.getAllByRole('checkbox')[1]);
  expect(onChange).toHaveBeenLastCalledWith([rows[0], rows[2]]);
});

it('follows the chosen row by its id when the data changes', async () => {
  const props = { columns, enableRowSelection: true, getRowId: (row: Row) => row.id };
  const { rerender } = render(<DataTable data={rows} {...props} />);
  await userEvent.click(screen.getAllByRole('checkbox')[2]);
  rerender(<DataTable data={rows.slice(1)} {...props} />);
  expect(checked()).toHaveLength(1);
  expect(checked()[0]).toContain('Bob');
});

function Editable({ onEdit }: { onEdit: (value: string) => void }) {
  const [data, setData] = useState(rows);
  return (
    <DataGrid
      data={data}
      columns={columns}
      filters={filters}
      pageSize={2}
      editableColumns={['name', 'size']}
      onCellChange={(index, columnId, value) => {
        onEdit(value);
        setData(data.map((row, i) => (i === index ? { ...row, [columnId]: value } : row)));
      }}
    />
  );
}

it('stays on the page after an edit, and goes to the first one for another filter', async () => {
  const user = userEvent.setup();
  const onEdit = vi.fn();
  render(<Editable onEdit={onEdit} />);
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.dblClick(screen.getByRole('cell', { name: 'Cleo' }));
  await user.keyboard('!{Enter}');
  expect(onEdit).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('cell', { name: /Cleo/ })).toBeInTheDocument();
  expect(screen.getByText(/2 of 2/)).toBeInTheDocument();
  // "a" is in all but one of the names.
  filterByName('a');
  expect(screen.getByRole('cell', { name: 'Ada' })).toBeInTheDocument();
});

it('goes back to the last page that is left when rows go away', async () => {
  const { rerender } = render(<DataTable data={rows} columns={columns} pageSize={2} />);
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  rerender(<DataTable data={rows.slice(0, 2)} columns={columns} pageSize={2} />);
  expect(screen.getByRole('cell', { name: 'Ada' })).toBeInTheDocument();
});

it('does not report a cell that was only looked at', () => {
  const onEdit = vi.fn();
  render(<Editable onEdit={onEdit} />);
  fireEvent.doubleClick(screen.getByRole('cell', { name: '0' }));
  fireEvent.blur(screen.getByRole('textbox', { name: 'Size' }));
  expect(onEdit).not.toHaveBeenCalled();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

it('exports computed, nested and grouped columns', async () => {
  const download = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => {});
  type Order = { owner?: { name: string }; price: number };
  const orders: Order[] = [{ owner: { name: 'Ada' }, price: 2 }, { price: 3 }];
  const grouped: ColumnDef<Order, unknown>[] = [
    { id: 'owner', accessorFn: (row) => row.owner?.name ?? 'none', header: 'Owner' },
    {
      header: 'More',
      columns: [
        { accessorKey: 'owner.name', header: 'Name' },
        { id: 'double', accessorFn: (row) => row.price * 2 },
      ],
    },
  ];
  render(<DataTable data={orders} columns={grouped} exportable={{ formats: ['csv'] }} />);
  await userEvent.click(screen.getByRole('button', { name: /export/i }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'CSV' }));
  expect(download).toHaveBeenCalledWith('data.csv', 'Owner,Name,double\nAda,Ada,4\nnone,,6');
});

it('keeps the state that a router has in the history', async () => {
  render(<DataTable data={rows} columns={columns} filters={filters} />);
  filterByName('Ada');
  const replace = vi.spyOn(window.history, 'replaceState');
  await waitFor(() => expect(replace).toHaveBeenCalled());
  expect(window.history.state).toEqual({ router: 1 });
});

it('SavedViews works when the browser blocks storage', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  render(
    <DataTable
      data={rows}
      columns={columns}
      filters={filters}
      toolbar={<SavedViews urlKey="f" />}
    />,
  );
  expect(screen.getByRole('combobox', { name: 'Saved views' })).toBeInTheDocument();
});

it('shows every row for a broken filter link', () => {
  const link = btoa(JSON.stringify({ _v: 'v1', r: {} })).replace(/=/g, '');
  window.history.replaceState(null, '', `/?f=${link}`);
  render(<DataTable data={rows} columns={columns} filters={filters} />);
  expect(screen.getAllByRole('row')).toHaveLength(5);
});
