import type { Column, Row, RowData, Table } from '@tanstack/react-table';

import { useOfficina } from '@officina/ui/internal';
import { useMemo } from 'react';

/** What counts for the order: a number for dates and booleans, `undefined` for no value. */
function plain(value: unknown): unknown {
  const result = value instanceof Date || typeof value === 'boolean' ? Number(value) : value;
  return result === null || Number.isNaN(result) ? undefined : result;
}

const isNumeric = (value: unknown): value is number | bigint =>
  typeof value === 'number' || typeof value === 'bigint';

/**
 * Options that replace two guesses of TanStack Table. Its automatic order looks at the rows after the
 * tenth only, so that a short table put "apple" after "Zebra" and "10" before "9", and empty cells
 * mixed up the rest. Its search leaves out a column whose first cell is empty.
 */
export function useTableDefaults<TData extends RowData>() {
  const { locale, dateLocale } = useOfficina();
  const language = locale ?? dateLocale?.code;
  return useMemo(() => {
    const collator = new Intl.Collator(language, { numeric: true });
    return {
      defaultColumn: {
        // Cells without a value come after all others, where the table itself puts `undefined`.
        sortingFn: (rowA: Row<TData>, rowB: Row<TData>, columnId: string) => {
          const a = plain(rowA.getValue(columnId));
          const b = plain(rowB.getValue(columnId));
          if (a === b) return 0;
          if (a === undefined) return 1;
          if (b === undefined) return -1;
          if (isNumeric(a) && isNumeric(b)) return a < b ? -1 : a > b ? 1 : 0;
          // It makes text of anything else.
          return collator.compare(a as string, b as string);
        },
      },
    };
  }, [language]);
}

/** Whether the search looks at a column: when any of its cells holds text or a number. */
export const isSearchable = <TData extends RowData>(table: Table<TData>, column: Column<TData>) =>
  Boolean(column.accessorFn) &&
  table
    .getCoreRowModel()
    .flatRows.some((row) => ['string', 'number'].includes(typeof row.getValue(column.id)));
