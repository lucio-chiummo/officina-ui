import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import type { ExportColumn } from './types';

import { formatExportValue, getExportHeader } from './types';

/** What the fonts of a PDF can show: the letters of Windows code page 1252. */
const UNKNOWN_LETTER =
  // eslint-disable-next-line no-control-regex -- control characters do no harm
  /[^\u0000-\u00FF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u;

/** The same text with letters that the fonts have, where there is one that looks alike. */
const toPdfText = (text: string): string =>
  text
    .normalize('NFC')
    // Narrow spaces, as French puts between thousands, and the minus sign of some languages.
    .replace(/[\u2000-\u200A\u202F\u205F\u3000]/g, '\u00A0')
    .replace(/\u2212/g, '-')
    // Marks without a shape of their own, such as those for the direction of the text.
    .replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '');

/** The fonts of a PDF do not have some of the letters, and would show others in their place. */
export class PdfLettersError extends Error {
  // Not the class: importing it would load the PDF writer.
  override name = 'PdfLettersError';
}

/**
 * Saves the rows as a PDF. Throws a `PdfLettersError` for text in an alphabet that its fonts do not
 * have, such as Arabic, Greek or Polish: a font with all of them takes megabytes.
 */
export function exportPdf<T extends object>(
  data: T[],
  filename: string,
  columns: ExportColumn<T>[],
): void {
  const body = data.map((row) =>
    columns.map((column) => toPdfText(formatExportValue(row, column))),
  );
  const head = [columns.map((column) => toPdfText(getExportHeader(column)))];
  if ([...head, ...body].some((cells) => cells.some((text) => UNKNOWN_LETTER.test(text)))) {
    throw new PdfLettersError('The fonts of a PDF do not have all letters of these rows.');
  }
  const document = new jsPDF();
  autoTable(document, { body, head });
  document.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
