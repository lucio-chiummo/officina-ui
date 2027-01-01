import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { FilterFieldDef } from '../filters-core';

import { DataGrid, type DataGridColumn } from './DataGrid';

describe('DataGrid', () => {
  type Row = { id: number; name: string; role: string };
  const columns: DataGridColumn<Row>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'role', header: 'Role' },
  ];
  const data: Row[] = [
    { id: 1, name: 'Alice', role: 'Engineer' },
    { id: 2, name: 'Bob', role: 'Designer' },
  ];
  const filterFields: FilterFieldDef<Row>[] = [{ id: 'role', label: 'Role', type: 'string' }];

  it('renders all rows and headers', () => {
    render(<DataGrid data={data} columns={columns} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
  });

  it('sorts by column on header click', async () => {
    const user = userEvent.setup();
    render(<DataGrid data={data} columns={columns} />);
    const nameHeader = screen.getByText('Name');
    await user.click(nameHeader);
    const cells = screen.getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('Alice');
  });

  it('sorts with the keyboard and announces the direction', async () => {
    const user = userEvent.setup();
    render(<DataGrid data={data} columns={columns} />);
    const header = screen.getByRole('columnheader', { name: 'Name' });
    expect(header).not.toHaveAttribute('aria-sort');
    await user.tab();
    await user.keyboard('{Enter}');
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    await user.keyboard('{Enter}');
    expect(header).toHaveAttribute('aria-sort', 'descending');
  });

  it('edits with the keyboard and keeps focus on the cell', async () => {
    const user = userEvent.setup();
    const onCellChange = vi.fn();
    render(
      <DataGrid
        data={data}
        columns={columns}
        editableColumns={['name']}
        onCellChange={onCellChange}
      />,
    );
    const cell = screen.getByRole('cell', { name: 'Alice' });
    cell.focus();
    await user.keyboard('{Enter}');
    const field = screen.getByRole('textbox', { name: 'Name' });
    expect(field).toHaveFocus();
    await user.clear(field);
    await user.type(field, 'Alma{Enter}');
    expect(onCellChange.mock.calls).toEqual([[0, 'name', 'Alma']]);
    expect(cell).toHaveFocus();

    await user.keyboard('{F2}');
    await user.keyboard('x{Escape}');
    expect(onCellChange).toHaveBeenCalledOnce();
    expect(cell).toHaveFocus();
  });

  it('reports the index in data of an edited row, after sorting', async () => {
    const user = userEvent.setup();
    const onCellChange = vi.fn();
    render(
      <DataGrid
        data={data}
        columns={columns}
        editableColumns={['name']}
        onCellChange={onCellChange}
      />,
    );
    const header = screen.getByRole('button', { name: 'Name' });
    await user.click(header);
    await user.click(header);
    expect(screen.getAllByRole('cell')[0]).toHaveTextContent('Bob');
    await user.dblClick(screen.getByRole('cell', { name: 'Bob' }));
    await user.keyboard('by{Enter}');
    expect(onCellChange).toHaveBeenCalledWith(1, 'name', expect.any(String));
  });

  it('reports the index in data of an edited row, after filtering', async () => {
    const user = userEvent.setup();
    const onCellChange = vi.fn();
    render(
      <DataGrid
        data={data}
        columns={columns}
        editableColumns={['name']}
        onCellChange={onCellChange}
        filters={{ fields: filterFields, mode: 'client' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: /add filter/i }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Role' }));
    await user.type(screen.getByLabelText('Role value'), 'Design');
    await user.dblClick(screen.getByText('Bob'));
    await user.keyboard('by{Enter}');
    expect(onCellChange).toHaveBeenCalledWith(1, 'name', expect.any(String));
  });

  it('applies universal filters in client mode', async () => {
    const user = userEvent.setup();
    render(
      <DataGrid data={data} columns={columns} filters={{ fields: filterFields, mode: 'client' }} />,
    );

    await user.click(screen.getByRole('button', { name: /add filter/i }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Role' }));
    await user.type(screen.getByLabelText('Role value'), 'Design');

    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
  });
});
