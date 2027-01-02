import { cn, commonText, isComposing, useMessages } from '@officina/ui/internal';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type Row,
  type Table,
  type SortingState,
} from '@tanstack/react-table';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

import type { FilterDialect, FilterFieldDef, FilterMode } from '../filters-core';

import { FilterBar, FiltersProvider, useFilters } from '../Filters';
import { useFoundRows } from '../use-found-rows';
import { usePageReset } from '../use-page-reset';
import { useSameRows } from '../use-same-rows';
import { useServerQuery } from '../use-server-query';
import { isSearchable, useTableDefaults } from '../use-table-defaults';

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
  /**
   * Column accessorKey/id values that can be edited in place, with a double click, or Enter or F2 on
   * the focused cell.
   */
  editableColumns?: string[];
  /** Called when an editable cell is committed. `rowIndex` is the row's index in `data`. */
  onCellChange?: (rowIndex: number, columnId: string, value: string) => void;
  /**
   * The id of a row, such as `(row) => row.id`. Set it when rows can be added, removed or reordered
   * while someone edits a cell: without it, the field stays at the same position in `data`.
   */
  getRowId?: (row: TData) => string;
  /** Row height/padding density. */
  density?: 'comfortable' | 'compact';
  /** Controlled global search term. */
  globalFilter?: string;
  /** Rows per page. Longer data gets page buttons. */
  pageSize?: number;
  /** Keep the header visible while scrolling. */
  stickyHeader?: boolean;
  /** Per-column filter configuration. */
  filters?: DataGridFilters<TData>;
  className?: string;
};

type EditingCell<TData> = { rowId: string; columnId: string; row: TData } | null;

function SortIcon({ sorted }: { sorted: false | 'asc' | 'desc' }) {
  if (sorted === 'asc') return <ChevronUp className="oui:size-3.5 oui:shrink-0" />;
  if (sorted === 'desc') return <ChevronDown className="oui:size-3.5 oui:shrink-0" />;
  return <ChevronsUpDown className="oui:size-3.5 oui:shrink-0 oui:opacity-40" />;
}

function EditableCell({
  label,
  value,
  onCommit,
  onAbort,
}: {
  label: string;
  value: string;
  onCommit: (next: string) => void;
  onAbort: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  /** Enter and Escape end the editing; the blur that follows must not commit again. */
  const isDone = useRef(false);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  /** What the field started with: a refresh may put another row, or another value, under it. */
  const [initial] = useState(value);
  // Only a change: looking at a cell must not turn a number or nothing into text.
  const commit = (next: string) => (next === initial ? onAbort() : onCommit(next));

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key !== 'Enter' && e.key !== 'Escape') || isComposing(e)) return;
    e.preventDefault();
    e.stopPropagation();
    isDone.current = true;
    const cell = e.currentTarget.closest('td');
    if (e.key === 'Enter') commit(e.currentTarget.value);
    else onAbort();
    // The field disappears: keep the place in the grid.
    cell?.focus();
  };

  return (
    <input
      ref={ref}
      defaultValue={initial}
      aria-label={label}
      onBlur={(e) => {
        if (!isDone.current) commit(e.currentTarget.value);
      }}
      onKeyDown={handleKeyDown}
      className="oui:w-full oui:rounded oui:border oui:border-[var(--color-accent)] oui:bg-[var(--color-bg-base)] oui:px-1.5 oui:py-0.5 oui:text-sm oui:ring-2 oui:ring-[var(--color-accent)]/25 oui:outline-none"
    />
  );
}

/** What the field that edits a cell is called: the header, when it is plain text. */
const headerLabel = (header: unknown, columnId: string) =>
  typeof header === 'string' ? header : columnId;

type DataGridBaseProps<TData extends object> = Omit<DataGridProps<TData>, 'filters'> & {
  /** The filters as text. Another text means other filters. */
  filterKey?: string;
};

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
  filterKey,
  getRowId,
}: DataGridBaseProps<TData>) {
  const t = useMessages('common', commonText);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [editing, setEditing] = useState<EditingCell<TData>>(null);

  const defaults = useTableDefaults<TData>();
  const table: Table<TData> = useReactTable<TData>({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    ...defaults,
    ...(getRowId ? { getRowId } : {}),
    getColumnCanGlobalFilter: (column) => isSearchable(table, column),
    initialState: { pagination: { pageSize } },
  });
  usePageReset(table, pageSize, sorting, globalFilter, filterKey);
  const foundRows = useFoundRows(table, globalFilter, filterKey);

  /** The name that `editableColumns` has for a column. Its id has no dots: "owner_name". */
  const editableName = ({ id, columnDef }: Column<TData>) =>
    editableColumns?.find(
      (name) => name === id || ('accessorKey' in columnDef && name === columnDef.accessorKey),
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
      <span role="status" className="oui:sr-only">
        {foundRows}
      </span>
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
                  colSpan={header.colSpan}
                  scope={header.colSpan > 1 ? 'colgroup' : 'col'}
                  aria-sort={
                    header.column.getIsSorted() === 'asc'
                      ? 'ascending'
                      : header.column.getIsSorted() === 'desc'
                        ? 'descending'
                        : undefined
                  }
                  className={cn(
                    'oui:text-start oui:text-xs oui:font-semibold oui:tracking-wider oui:whitespace-nowrap oui:text-[var(--color-fg-muted)] oui:uppercase',
                    tdClass,
                  )}
                >
                  {header.isPlaceholder ? null : header.column.getCanSort() ? (
                    <button
                      type="button"
                      onClick={header.column.getToggleSortingHandler()}
                      className="oui:flex oui:cursor-pointer oui:items-center oui:gap-1 oui:rounded oui:tracking-wider oui:uppercase oui:select-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <SortIcon sorted={header.column.getIsSorted()} />
                    </button>
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="oui:border-b oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:transition-colors oui:last:border-0 oui:hover:bg-[var(--color-bg-muted)]"
            >
              {row.getVisibleCells().map((cell) => {
                const isEditingThis =
                  editing?.rowId === row.id && editing.columnId === cell.column.id;
                const name = editableName(cell.column);
                const canEdit = name !== undefined;

                return (
                  <td
                    key={cell.id}
                    className={cn(
                      'oui:text-[var(--color-fg-base)]',
                      tdClass,
                      canEdit &&
                        !isEditingThis &&
                        'oui:cursor-pointer oui:hover:bg-[var(--color-accent-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:focus-visible:ring-inset',
                    )}
                    {...(canEdit
                      ? {
                          tabIndex: 0,
                          onDoubleClick: () =>
                            setEditing({
                              rowId: row.id,
                              columnId: cell.column.id,
                              row: row.original,
                            }),
                          onKeyDown: (event: KeyboardEvent<HTMLTableCellElement>) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key !== 'Enter' && event.key !== 'F2') return;
                            event.preventDefault();
                            setEditing({
                              rowId: row.id,
                              columnId: cell.column.id,
                              row: row.original,
                            });
                          },
                        }
                      : {})}
                  >
                    {isEditingThis ? (
                      <EditableCell
                        label={headerLabel(cell.column.columnDef.header, cell.column.id)}
                        value={cellValue(row, cell.column.id)}
                        onCommit={(next) => {
                          // Without `getRowId`, rows that are added move the field to another row.
                          const index = editing ? data.indexOf(editing.row) : -1;
                          onCellChange?.(
                            index < 0 ? row.index : index,
                            name ?? cell.column.id,
                            next,
                          );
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
          <span aria-live="polite">
            {t.pageOf(table.getState().pagination.pageIndex + 1, table.getPageCount())}
          </span>
          <div className="oui:flex oui:gap-1">
            <button
              type="button"
              // Not `disabled`: that would drop the focus from the button.
              aria-disabled={!table.getCanPreviousPage()}
              onClick={() => {
                if (table.getCanPreviousPage()) table.previousPage();
              }}
              className="oui:rounded oui:px-2 oui:py-1 oui:hover:bg-[var(--color-bg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:aria-disabled:opacity-40"
            >
              {t.previous}
            </button>
            <button
              type="button"
              // Not `disabled`: that would drop the focus from the button.
              aria-disabled={!table.getCanNextPage()}
              onClick={() => {
                if (table.getCanNextPage()) table.nextPage();
              }}
              className="oui:rounded oui:px-2 oui:py-1 oui:hover:bg-[var(--color-bg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:aria-disabled:opacity-40"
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
  onCellChange,
  ...props
}: DataGridProps<TData> & { filters: DataGridFilters<TData> }) {
  const { dialect, fields, mode, onServerQueryChange, urlKey } = filters;
  const controls = useFilters<TData>({
    fields,
    mode,
    ...(urlKey ? { urlKey } : {}),
    ...(dialect ? { dialect } : {}),
  });

  const { filter } = controls;
  const visibleData = useSameRows(
    useMemo(() => (mode === 'client' ? filter(data) : data), [filter, data, mode]),
  );

  useServerQuery(controls, onServerQueryChange);

  return (
    <FiltersProvider value={controls}>
      <div className="oui:space-y-2">
        <FilterBar />
        <DataGridBase
          data={visibleData}
          filterKey={controls.encodedUrl}
          {...(className ? { className } : {})}
          {...(onCellChange
            ? {
                // The grid only knows the filtered rows: point at the row in `data`.
                onCellChange: (rowIndex: number, columnId: string, value: string) => {
                  const row = visibleData[rowIndex];
                  if (row) onCellChange(data.indexOf(row), columnId, value);
                },
              }
            : {})}
          {...props}
        />
      </div>
    </FiltersProvider>
  );
}

export function DataGrid<TData extends object>(props: DataGridProps<TData>) {
  if (props.filters) return <DataGridWithFilters {...props} filters={props.filters} />;
  return <DataGridBase {...props} />;
}

export { createColumnHelper };
