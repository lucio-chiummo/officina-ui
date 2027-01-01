import { cn, useMessages, commonText } from '@officina/ui/internal';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
} from '@tanstack/react-table';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

import type { FilterDialect, FilterFieldDef, FilterMode } from '../filters-core';

import { FilterBar, FiltersProvider, useFilters } from '../Filters';

export type DataGridColumn<TData extends object> = ColumnDef<TData, unknown>;

export type DataGridFilters<TData extends object> = {
  fields: FilterFieldDef<TData>[];
  mode: FilterMode;
  urlKey?: string;
  dialect?: FilterDialect;
  onServerQueryChange?: (params: URLSearchParams) => void;
};

export type DataGridProps<TData extends object> = {
  /** Row data. */
  data: TData[];
  /** Column definitions. */
  columns: DataGridColumn<TData>[];
  /** Column accessorKey/id values that allow double-click inline editing. */
  editableColumns?: string[];
  /** Called when an editable cell is committed. */
  onCellChange?: (rowIndex: number, columnId: string, value: string) => void;
  /** Row height/padding density. */
  density?: 'comfortable' | 'compact';
  /** Controlled global search term. */
  globalFilter?: string;
  /** Rows per page; enables pagination when set. */
  pageSize?: number;
  /** Keep the header visible while scrolling. */
  stickyHeader?: boolean;
  /** Per-column filter configuration. */
  filters?: DataGridFilters<TData>;
  className?: string;
};

type EditingCell = { rowIndex: number; columnId: string } | null;

function SortIcon({ sorted }: { sorted: false | 'asc' | 'desc' }) {
  if (sorted === 'asc') return <ChevronUp className="oui:size-3.5 oui:shrink-0" />;
  if (sorted === 'desc') return <ChevronDown className="oui:size-3.5 oui:shrink-0" />;
  return <ChevronsUpDown className="oui:size-3.5 oui:shrink-0 oui:opacity-40" />;
}

function EditableCell({
  value,
  onCommit,
  onAbort,
}: {
  value: string;
  onCommit: (next: string) => void;
  onAbort: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') onCommit(e.currentTarget.value);
    if (e.key === 'Escape') onAbort();
  };

  return (
    <input
      ref={ref}
      defaultValue={value}
      onBlur={(e) => onCommit(e.currentTarget.value)}
      onKeyDown={handleKeyDown}
      className="oui:w-full oui:rounded oui:border oui:border-[var(--color-accent)] oui:bg-[var(--color-bg-base)] oui:px-1.5 oui:py-0.5 oui:text-sm oui:ring-2 oui:ring-[var(--color-accent)]/25 oui:outline-none"
    />
  );
}

type DataGridBaseProps<TData extends object> = Omit<DataGridProps<TData>, 'filters'>;

function DataGridBase<TData extends object>({
  data,
  columns,
  editableColumns,
  onCellChange,
  density = 'comfortable',
  globalFilter,
  pageSize = 50,
  stickyHeader = false,
  className,
}: DataGridBaseProps<TData>) {
  const t = useMessages('common', commonText);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [editing, setEditing] = useState<EditingCell>(null);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const isEditable = useCallback(
    (columnId: string) => editableColumns?.includes(columnId) ?? false,
    [editableColumns],
  );

  const cellValue = (row: Row<TData>, columnId: string): string => {
    const v = row.getValue(columnId);
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    return JSON.stringify(v);
  };

  const tdClass = density === 'compact' ? 'oui:px-3 oui:py-1' : 'oui:px-4 oui:py-2.5';

  return (
    <div
      className={cn(
        'oui:overflow-auto oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border)]',
        className,
      )}
    >
      <table className="oui:w-full oui:min-w-max oui:border-collapse oui:text-sm">
        <thead className={cn(stickyHeader && 'oui:sticky oui:top-0 oui:z-10')}>
          {table.getHeaderGroups().map((hg) => (
            <tr
              key={hg.id}
              className="oui:border-b oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)]"
            >
              {hg.headers.map((header) => (
                <th
                  key={header.id}
                  className={cn(
                    'oui:text-start oui:text-xs oui:font-semibold oui:tracking-wider oui:whitespace-nowrap oui:text-[var(--color-fg-muted)] oui:uppercase',
                    tdClass,
                    header.column.getCanSort() && 'oui:cursor-pointer oui:select-none',
                  )}
                  onClick={header.column.getToggleSortingHandler()}
                >
                  <div className="oui:flex oui:items-center oui:gap-1">
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getCanSort() && (
                      <SortIcon sorted={header.column.getIsSorted()} />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row, rowIndex) => (
            <tr
              key={row.id}
              className="oui:border-b oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:transition-colors oui:last:border-0 oui:hover:bg-[var(--color-bg-muted)]"
            >
              {row.getVisibleCells().map((cell) => {
                const isEditingThis =
                  editing?.rowIndex === rowIndex && editing.columnId === cell.column.id;
                const canEdit = isEditable(cell.column.id);

                return (
                  <td
                    key={cell.id}
                    className={cn(
                      'oui:text-[var(--color-fg-base)]',
                      tdClass,
                      canEdit &&
                        !isEditingThis &&
                        'oui:cursor-pointer oui:hover:bg-[var(--color-accent-muted)]',
                    )}
                    onDoubleClick={() => {
                      if (canEdit) setEditing({ rowIndex, columnId: cell.column.id });
                    }}
                  >
                    {isEditingThis ? (
                      <EditableCell
                        value={cellValue(row, cell.column.id)}
                        onCommit={(next) => {
                          onCellChange?.(rowIndex, cell.column.id, next);
                          setEditing(null);
                        }}
                        onAbort={() => setEditing(null)}
                      />
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {table.getPageCount() > 1 && (
        <div className="oui:flex oui:items-center oui:justify-between oui:border-t oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:px-4 oui:py-2 oui:text-xs oui:text-[var(--color-fg-muted)]">
          <span>
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <div className="oui:flex oui:gap-1">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="oui:rounded oui:px-2 oui:py-1 oui:hover:bg-[var(--color-bg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:disabled:opacity-40"
            >
              {t.previous}
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="oui:rounded oui:px-2 oui:py-1 oui:hover:bg-[var(--color-bg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:disabled:opacity-40"
            >
              {t.next}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DataGridWithFilters<TData extends object>({
  filters,
  data,
  className,
  ...props
}: DataGridProps<TData> & { filters: DataGridFilters<TData> }) {
  const { dialect, fields, mode, onServerQueryChange, urlKey } = filters;
  const controls = useFilters<TData>({
    fields,
    mode,
    ...(urlKey ? { urlKey } : {}),
    ...(dialect ? { dialect } : {}),
  });

  const visibleData = useMemo(
    () => (mode === 'client' ? controls.filter(data) : data),
    [controls, data, mode],
  );

  useEffect(() => {
    if (mode !== 'server') return;
    onServerQueryChange?.(controls.queryParams);
  }, [controls.queryParams, controls.queryString, mode, onServerQueryChange]);

  return (
    <FiltersProvider value={controls}>
      <div className="oui:space-y-2">
        <FilterBar />
        <DataGridBase data={visibleData} {...(className ? { className } : {})} {...props} />
      </div>
    </FiltersProvider>
  );
}

export function DataGrid<TData extends object>(props: DataGridProps<TData>) {
  if (props.filters) return <DataGridWithFilters {...props} filters={props.filters} />;
  return <DataGridBase {...props} />;
}

export { createColumnHelper };
