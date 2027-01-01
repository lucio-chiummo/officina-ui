import { getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { ColumnsToggle } from './ColumnsToggle';

const columns: ColumnDef<{ name: string; plan: string }>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'plan', header: () => <b>Plan</b> },
];

it('names every column, and hides and shows it', async () => {
  const user = userEvent.setup();
  function Example() {
    const table = useReactTable({ data: [], columns, getCoreRowModel: getCoreRowModel() });
    return (
      <>
        <ColumnsToggle table={table} />
        <p>{table.getVisibleLeafColumns().map((column) => column.id)}</p>
      </>
    );
  }
  render(<Example />);
  await user.click(screen.getByRole('button', { name: 'Columns' }));
  // The header of this one is a component: its source code is no name.
  await user.click(screen.getByRole('checkbox', { name: 'plan' }));
  expect(screen.getByText('name')).toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: 'Name' }));
  expect(screen.queryByText('name')).not.toBeInTheDocument();
});
