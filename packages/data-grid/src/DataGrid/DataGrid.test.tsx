import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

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

  it('applies universal filters in client mode', async () => {
    const user = userEvent.setup();
    render(
      <DataGrid data={data} columns={columns} filters={{ fields: filterFields, mode: 'client' }} />,
    );

    await user.click(screen.getByRole('button', { name: /add filter/i }));
    await user.click(screen.getByRole('button', { name: 'Role' }));
    await user.type(screen.getByLabelText('Role value'), 'Design');

    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
  });
});
