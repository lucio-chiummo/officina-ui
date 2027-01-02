import { cn, useMessages, commonText, dataTableText } from '@officina/ui/internal';
import { EmptyState, SkeletonRow } from '@officina/ui/states';
/**
 * DataTable — TanStack Table v8 wrapper.
 * Why: PLAN.md §3 / §9.3. Headless primitive: features (sort/filter/pagination/selection)
 * are wired by the consuming feature; this component renders the result.
 */
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  type Table,
} from '@tanstack/react-table';
import { useCallback, useId, useMemo, useState, type ReactNode } from 'react';

import type { ExportColumn } from '../export/types';
import type { FilterDialect, FilterFieldDef, FilterMode } from '../filters-core';

import { FilterBar, FiltersProvider, useFilters } from '../Filters';
import { useFoundRows } from '../use-found-rows';
import { usePageReset } from '../use-page-reset';
import { useSameRows } from '../use-same-rows';
import { useServerQuery } from '../use-server-query';
import { isSearchable, useTableDefaults } from '../use-table-defaults';
import { ExportToolbar, type ExportFormat } from './ExportToolbar';

export type DataTableFilters<TData extends object> = {
  fields: FilterFieldDef<TData>[];
  mode: FilterMode;
  urlKey?: string;
  dialect?: FilterDialect;
  onServerQueryChange?: (params: URLSearchParams) => void;
};

export type DataTableProps<TData extends object> = {
  /** Row data. */
  data: TData[];
  /** TanStack Table column definitions. */
  columns: ColumnDef<TData, unknown>[];
  /** Show a loading skeleton instead of rows. */
  isLoading?: boolean;
  /** Heading for the empty state. */
  emptyTitle?: string;
  /** Description for the empty state. */
  emptyDescription?: string | undefined;
  /** Row height/padding density. */
  density?: 'comfortable' | 'compact';
  /** When set, table renders a checkbox column and reports row selection. */
  enableRowSelection?: boolean;
  /** Called with the selected rows when selection changes, also those that a filter hides. */
  onRowSelectionChange?: (rows: TData[]) => void;
  /**
   * The id of a row, such as `(row) => row.id`. Set it when rows can be added, removed or reordered
   * while some are selected: without it, the selection stays at the same positions in `data`.
   */
  getRowId?: (row: TData) => string;
  /** Called when a row is clicked. */
  onRowClick?: (row: TData) => void;
  /** Controlled global search term. */
  globalFilter?: string;
  /** Rows per page; enables pagination when set. */
  pageSize?: number;
  /** Custom toolbar rendered above the table. */
  toolbar?: ReactNode;
  exportable?: {
    columns?: ExportColumn<TData>[];
    filename?: string;
    formats?: ExportFormat[];
    scope?: 'visible' | 'all' | 'selected';
  };
  filters?: DataTableFilters<TData>;
  className?: string;
};

function getExportColumns<TData extends object>(
  columns: ColumnDef<TData, unknown>[],
): ExportColumn<TData>[] {
  return columns.flatMap((column) => {
    const { accessorKey, accessorFn, ...candidate } = column as {
      id?: string;
      accessorKey?: string;
      accessorFn?: (row: TData, index: number) => unknown;
      header?: ReactNode | ((props: unknown) => ReactNode);
      columns?: ColumnDef<TData, unknown>[];
    };
    if (candidate.columns) return getExportColumns(candidate.columns);
    const header =
      typeof candidate.header === 'string' || typeof candidate.header === 'number'
        ? String(candidate.header)
        : undefined;
    const key = accessorKey ?? (accessorFn ? (candidate.id ?? header) : undefined);
    if (!key) return [];
    return [
      {
        header: header ?? key,
        key: key as keyof TData & string,
        ...(accessorFn ? { value: (row: TData) => accessorFn(row, 0) } : {}),
        // As in the table, "owner.name" is the name in the owner.
        ...(accessorKey?.includes('.')
          ? {
              value: (row: TData) =>
                accessorKey
                  .split('.')
                  .reduce<unknown>(
                    (value, part) => (value as Record<string, unknown> | undefined)?.[part],
                    row,
                  ),
            }
          : {}),
      },
    ];
  });
}

type DataTableBaseProps<TData extends object> = Omit<DataTableProps<TData>, 'filters'> & {
  /** All rows, when `data` has only those that the filters let through. */
  allData?: TData[];
  /** The filters as text. Another text means other filters. */
  filterKey?: string;
};

function DataTableBase<TData extends object>({
  data,
  columns,
  isLoading,
  emptyTitle: emptyTitleProp,
  emptyDescription,
  density = 'comfortable',
  enableRowSelection,
  onRowSelectionChange,
  onRowClick,
  globalFilter,
  pageSize = 25,
  toolbar,
  exportable,
  className,
  getRowId,
  allData = data,
  filterKey,
}: DataTableBaseProps<TData>) {
  const t = useMessages('dataTable', dataTableText);
  const common = useMessages('common', commonText);
  const tableId = useId();
  const emptyTitle = emptyTitleProp ?? t.empty;
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const tableColumns = useMemo<ColumnDef<TData, unknown>[]>(
    () =>
      enableRowSelection
        ? [
            {
              id: '__select',
              enableSorting: false,
              header: ({ table }) => (
                <input
                  aria-label={t.selectAll}
                  ref={(element) => {
                    if (element) element.indeterminate = table.getIsSomePageRowsSelected();
                  }}
                  checked={table.getIsAllPageRowsSelected()}
                  className="oui:size-4 oui:rounded oui:border-[var(--color-border-strong)]"
                  type="checkbox"
                  onChange={table.getToggleAllPageRowsSelectedHandler()}
                  onClick={(event) => event.stopPropagation()}
                />
              ),
              cell: ({ row }) => (
                <input
                  aria-label={t.selectRow}
                  aria-describedby={`${tableId}-${row.id}`}
                  checked={row.getIsSelected()}
                  className="oui:size-4 oui:rounded oui:border-[var(--color-border-strong)]"
                  disabled={!row.getCanSelect()}
                  type="checkbox"
                  onChange={row.getToggleSelectedHandler()}
                  onClick={(event) => event.stopPropagation()}
                />
              ),
            },
            ...columns,
          ]
        : columns,
    [columns, enableRowSelection, t, tableId],
  );

  // The position among all rows: a filter moves the others up, and the selection must not follow.
  const positions = useMemo(
    () => (allData === data ? null : new Map(allData.map((row, index) => [row, index]))),
    [allData, data],
  );
  const rowId = useCallback(
    (row: TData, index: number) => getRowId?.(row) ?? String(positions?.get(row) ?? index),
    [getRowId, positions],
  );
  const rowsOf = (selection: RowSelectionState) =>
    allData.filter((row, index) => selection[rowId(row, index)]);

  const defaults = useTableDefaults<TData>();
  const table: Table<TData> = useReactTable<TData>({
    data,
    getRowId: (row, index, parent) =>
      parent ? `${parent.id}.${String(index)}` : rowId(row, index),
    columns: tableColumns,
    state: { sorting, rowSelection, ...(globalFilter !== undefined ? { globalFilter } : {}) },
    onSortingChange: setSorting,
    onRowSelectionChange: (updater) => {
      const next = typeof updater === 'function' ? updater(rowSelection) : updater;
      setRowSelection(next);
      onRowSelectionChange?.(rowsOf(next));
    },
    enableRowSelection: enableRowSelection ?? false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    ...defaults,
    getColumnCanGlobalFilter: (column) => isSearchable(table, column),
    initialState: { pagination: { pageSize } },
  });
  usePageReset(table, pageSize, sorting, globalFilter, filterKey);
  const foundRows = useFoundRows(table, globalFilter, filterKey);

  const padCell =
    density === 'compact' ? 'oui:px-3 oui:py-1.5 oui:text-xs' : 'oui:px-4 oui:py-3 oui:text-sm';
  const exportColumns = exportable?.columns ?? getExportColumns(columns);
  const exportFormats = exportable?.formats ?? ['csv', 'xlsx', 'json', 'pdf'];
  const exportScope = exportable?.scope ?? 'visible';
  const isExportable = exportable !== undefined;
  const chosen = exportScope === 'selected' ? rowSelection : null;
  const visibleRows = table.getRowModel().rows;
  const sortedRows = table.getSortedRowModel().rows;
  const isSorted = sorting.length > 0;
  // Only when the rows are others: a large table would sort them again for every checkbox.
  const exportData = useMemo(() => {
    if (!isExportable) return [];
    if (exportScope === 'visible') return visibleRows.map((row) => row.original);
    const isSelected = exportScope === 'selected';
    const rows = isSelected ? allData.filter((row, index) => chosen?.[rowId(row, index)]) : data;
    if (!isSorted) return rows;
    // As the table sorts them. Rows that the search hides have no place there and come last.
    const shown = (isSelected ? sortedRows.filter(({ id }) => chosen?.[id]) : sortedRows).map(
      (row) => row.original,
    );
    const places = new Set(shown);
    return [...shown, ...rows.filter((row) => !places.has(row))];
  }, [isExportable, exportScope, visibleRows, sortedRows, isSorted, chosen, allData, data, rowId]);

  return (
    <div
      className={cn(
        'oui:flex oui:flex-col oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]',
        className,
      )}
    >
      {toolbar || exportable ? (
        <div className="oui:flex oui:flex-wrap oui:items-center oui:justify-between oui:gap-3 oui:border-b oui:border-[var(--color-border)] oui:p-3">
          <div>{toolbar}</div>
          {exportable ? (
            <ExportToolbar
              data={exportData}
              filename={exportable.filename ?? 'data'}
              formats={exportFormats}
              columns={exportColumns}
            />
          ) : null}
        </div>
      ) : null}
      <div className="oui:overflow-x-auto">
        <table className="oui:w-full oui:text-start">
          <thead className="oui:sticky oui:top-0 oui:bg-[var(--color-bg-subtle)]/80">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="oui:border-b oui:border-[var(--color-border)]">
                {hg.headers.map((header) => {
                  const sort = header.column.getIsSorted();
                  const canSort = header.column.getCanSort();
                  const headerContent = (
                    <>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {sort ? <span aria-hidden="true">{sort === 'asc' ? '▲' : '▼'}</span> : null}
                    </>
                  );
                  return (
                    <th
                      key={header.id}
                      colSpan={header.colSpan}
                      scope={header.colSpan > 1 ? 'colgroup' : 'col'}
                      aria-sort={
                        sort === 'asc' ? 'ascending' : sort === 'desc' ? 'descending' : undefined
                      }
                      className={cn(padCell, 'oui:font-medium oui:text-[var(--color-fg-muted)]')}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="oui:flex oui:cursor-pointer oui:items-center oui:gap-1 oui:select-none"
                        >
                          {headerContent}
                        </button>
                      ) : (
                        <div className="oui:flex oui:items-center oui:gap-1">{headerContent}</div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={table.getVisibleLeafColumns().length} className={padCell}>
                  <SkeletonRow rows={5} />
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={table.getVisibleLeafColumns().length} className="oui:p-8">
                  <EmptyState
                    title={emptyTitle}
                    {...(emptyDescription ? { description: emptyDescription } : {})}
                  />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    'oui:border-b oui:border-[var(--color-border-subtle)] oui:hover:bg-[var(--color-bg-subtle)]',
                    onRowClick &&
                      'oui:cursor-pointer oui:has-[[data-row-button]:focus-visible]:outline-2 oui:has-[[data-row-button]:focus-visible]:-outline-offset-2 oui:has-[[data-row-button]:focus-visible]:outline-[var(--color-accent)]',
                  )}
                  data-state={row.getIsSelected() ? 'selected' : undefined}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                >
                  {row.getVisibleCells().map((cell, index, cells) => {
                    const content = flexRender(cell.column.columnDef.cell, cell.getContext());
                    const first = cells[0]?.column.id === '__select' ? 1 : 0;
                    if (index !== first || !(onRowClick || enableRowSelection)) {
                      return (
                        <td key={cell.id} className={padCell}>
                          {content}
                        </td>
                      );
                    }
                    // The first cell says which row it is.
                    const contentId = `${tableId}-${row.id}`;
                    return (
                      <td key={cell.id} className={cn(padCell, 'oui:relative')}>
                        <span id={contentId} className="oui:contents">
                          {content}
                        </span>
                        {onRowClick ? (
                          // For the keyboard. The row handles the click.
                          <button
                            type="button"
                            id={`${contentId}-open`}
                            data-row-button=""
                            aria-labelledby={`${contentId}-open ${contentId}`}
                            className="oui:sr-only"
                          >
                            {t.openRow}
                          </button>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="oui:flex oui:items-center oui:justify-between oui:gap-3 oui:border-t oui:border-[var(--color-border)] oui:p-3 oui:text-xs">
        <span aria-live="polite" className="oui:text-[var(--color-fg-muted)]">
          {common.pageOf(table.getState().pagination.pageIndex + 1, table.getPageCount() || 1)}
        </span>
        <span role="status" className="oui:sr-only">
          {isLoading ? '' : foundRows}
        </span>
        <div className="oui:flex oui:items-center oui:gap-1">
          <button
            type="button"
            // Not `disabled`: that would drop the focus from the button.
            aria-disabled={!table.getCanPreviousPage()}
            onClick={() => {
              if (table.getCanPreviousPage()) table.previousPage();
            }}
            className="oui:rounded oui:border oui:border-[var(--color-border-strong)] oui:px-2 oui:py-1 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:aria-disabled:opacity-50"
          >
            {common.previous}
          </button>
          <button
            type="button"
            // Not `disabled`: that would drop the focus from the button.
            aria-disabled={!table.getCanNextPage()}
            onClick={() => {
              if (table.getCanNextPage()) table.nextPage();
            }}
            className="oui:rounded oui:border oui:border-[var(--color-border-strong)] oui:px-2 oui:py-1 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:aria-disabled:opacity-50"
          >
            {common.next}
          </button>
        </div>
      </div>
    </div>
  );
}

function DataTableWithFilters<TData extends object>({
  filters,
  toolbar,
  data,
  onRowClick,
  ...props
}: DataTableProps<TData> & { filters: DataTableFilters<TData> }) {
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
      <DataTableBase
        data={visibleData}
        allData={data}
        filterKey={controls.encodedUrl}
        toolbar={toolbar ?? <FilterBar />}
        {...(onRowClick ? { onRowClick } : {})}
        {...props}
      />
    </FiltersProvider>
  );
}

export function DataTable<TData extends object>(props: DataTableProps<TData>) {
  if (props.filters) return <DataTableWithFilters {...props} filters={props.filters} />;
  return <DataTableBase {...props} />;
}
