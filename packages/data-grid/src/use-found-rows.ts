import type { Table } from '@tanstack/react-table';

import { dataTableText, useMessages } from '@officina/ui/internal';
import { useState } from 'react';

/**
 * How many rows a search or the filters left, for a screen reader, which hears nothing of it otherwise.
 * Empty until someone searches: a table that only gets new rows would talk all the time.
 */
export function useFoundRows<TData>(table: Table<TData>, ...causes: unknown[]): string {
  const t = useMessages('dataTable', dataTableText);
  const cause = JSON.stringify(causes);
  const [initial] = useState(cause);
  return cause === initial ? '' : t.rowsFound(table.getFilteredRowModel().rows.length);
}
