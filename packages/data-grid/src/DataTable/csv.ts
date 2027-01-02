import type { ExportColumn } from '../export/types';

import { formatExportValue, getExportHeader, normalizeExportColumns } from '../export/types';

/**
 * Text that a spreadsheet would run as a formula when it opens the file. Numbers and phone numbers
 * that start with a sign are not in danger.
 */
const isFormula = (value: string): boolean =>
  /^[=@\t\r]/.test(value) ||
  (/^[+-]/.test(value) && !/^[+-][\d\s().,/-]*(e[+-]?\d+)?$/i.test(value));

const escapeCell = (value: string): string =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

/**
 * Writes rows as CSV. Text that a spreadsheet would run as a formula gets a `'` in front, because
 * the data may come from anyone. Set `escapeFormulas` to false for a program that reads the exact text.
 */
export function toCsv<T extends object>(
  rows: T[],
  columns: ExportColumn<T>[] | (keyof T & string)[],
  { escapeFormulas = true }: { escapeFormulas?: boolean } = {},
): string {
  const exportColumns = normalizeExportColumns(columns);
  const write = (values: string[]) =>
    values
      .map((value) => escapeCell(escapeFormulas && isFormula(value) ? `'${value}` : value))
      .join(',');
  return [
    write(exportColumns.map((column) => getExportHeader(column))),
    ...rows.map((row) => write(exportColumns.map((column) => formatExportValue(row, column)))),
  ].join('\n');
}

export function downloadCsv(filename: string, csv: string): void {
  // With a byte order mark, or Excel takes the text for another encoding than UTF-8.
  const blob = new Blob([`\uFEFF${csv.replace(/^\uFEFF/, '')}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
