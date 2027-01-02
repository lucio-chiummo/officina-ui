import type { Table } from '@tanstack/react-table';

import { useEffect, useRef } from 'react';

/**
 * Goes to the first page when the search, the filters or the order change, for a table with
 * `autoResetPageIndex: false`. By itself the table would also do it for every change of the data, such
 * as an edited cell or a refresh. Also follows another `pageSize`, which shows the same rows.
 */
export function usePageReset<TData>(table: Table<TData>, pageSize: number, ...causes: unknown[]) {
  const cause = JSON.stringify(causes);
  const last = useRef(cause);
  const { pageIndex } = table.getState().pagination;
  const lastPage = Math.max(table.getPageCount() - 1, 0);

  useEffect(() => {
    if (table.getState().pagination.pageSize !== pageSize) table.setPageSize(pageSize);
  }, [table, pageSize]);

  useEffect(() => {
    if (last.current !== cause) {
      last.current = cause;
      table.setPageIndex(0);
    } else if (pageIndex > lastPage) {
      // The rows of this page are gone.
      table.setPageIndex(lastPage);
    }
  }, [table, cause, pageIndex, lastPage]);
}
