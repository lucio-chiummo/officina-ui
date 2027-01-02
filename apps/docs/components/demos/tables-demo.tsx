'use client';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@officina/ui';
import {
  ColumnsToggle,
  DataGrid,
  DataTable,
  FacetedFilter,
  SavedViews,
  TableToolbar,
} from '@officina/data-grid';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  type Table as TanStackTable,
  useReactTable,
} from '@tanstack/react-table';
import { useMemo, useState } from 'react';

type Row = { id: string; name: string; status: string };

const statusOptions = [
  { value: 'live', label: 'Live' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

const demoRows: Row[] = [
  { id: '1', name: 'Officina', status: 'Live' },
  { id: '2', name: 'Template', status: 'Draft' },
];

function useDemoTable(data = demoRows) {
  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'status', header: 'Status' },
    ],
    [],
  );
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });
  return { columns, table };
}

/** The rows and visible columns of `table`. */
function DemoRows({ table }: { table: TanStackTable<Row> }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {table.getVisibleLeafColumns().map((column) => (
            <TableHead key={column.id}>{String(column.columnDef.header)}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function DataTableDemo() {
  const { columns } = useDemoTable();
  return (
    <DataTable
      columns={columns}
      data={[
        { id: '1', name: 'Officina', status: 'Live' },
        { id: '2', name: 'Template', status: 'Draft' },
      ]}
      density="compact"
      pageSize={2}
      exportable={{ filename: 'primitive-table', formats: ['csv'] }}
    />
  );
}

export function DataGridDemo() {
  const { columns } = useDemoTable();
  const [rows, setRows] = useState<Row[]>([
    { id: '1', name: 'Officina', status: 'Live' },
    { id: '2', name: 'Template', status: 'Draft' },
  ]);
  return (
    <DataGrid
      data={rows}
      columns={columns}
      editableColumns={['name', 'status']}
      pageSize={2}
      density="compact"
      onCellChange={(rowIndex, columnId, value) =>
        setRows((prev) =>
          prev.map((row, index) => (index === rowIndex ? { ...row, [columnId]: value } : row)),
        )
      }
    />
  );
}

export function TableDemo() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Plan</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Pro</TableCell>
          <TableCell>Active</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Starter</TableCell>
          <TableCell>Trial</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

export function TableToolbarDemo() {
  const [search, setSearch] = useState('');
  const [multi, setMulti] = useState<string[]>([]);
  const rows = useMemo(
    () =>
      demoRows.filter(
        (row) =>
          row.name.toLowerCase().includes(search.trim().toLowerCase()) &&
          (multi.length === 0 || multi.includes(row.status.toLowerCase())),
      ),
    [search, multi],
  );
  const { table } = useDemoTable(rows);
  return (
    <div className="w-full space-y-3">
      <TableToolbar
        search={{ value: search, onChange: setSearch, placeholder: 'Search table' }}
        filters={
          <FacetedFilter
            label="Status"
            options={statusOptions}
            value={multi}
            onChange={setMulti}
            showSearch
          />
        }
        columnsToggle={<ColumnsToggle table={table} />}
      />
      <DemoRows table={table} />
    </div>
  );
}

export function ColumnsToggleDemo() {
  const { table } = useDemoTable();
  return (
    <div className="w-full space-y-3">
      <ColumnsToggle table={table} />
      <DemoRows table={table} />
    </div>
  );
}

export function SavedViewsDemo() {
  const [savedView, setSavedView] = useState<string | null>(null);
  return (
    <SavedViews
      storageKey="primitive-views"
      value={savedView}
      onChange={(view) => setSavedView(view?.id ?? null)}
      currentFilters={{ status: 'live' }}
    />
  );
}
