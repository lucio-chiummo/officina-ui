import { strFromU8, unzipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toCsv } from '../DataTable';
import { exportJson } from './json';
import { exportPdf } from './pdf';
import { exportRows, exportTable, stableStringify } from './types';
import { buildSheet, buildXlsx, exportXlsx } from './xlsx';

const mocks = vi.hoisted(() => ({
  autoTable: vi.fn(),
  pdfSave: vi.fn(),
}));

vi.mock('jspdf', () => ({
  default: vi.fn(function () {
    return { save: mocks.pdfSave };
  }),
}));

vi.mock('jspdf-autotable', () => ({
  default: mocks.autoTable,
}));

type Row = {
  id: string;
  amount: number;
  meta: { b: number; a: number };
};

const rows: Row[] = [{ id: 'row,1', amount: 12.5, meta: { b: 2, a: 1 } }];

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('export helpers', () => {
  it('escapes CSV and applies headers, values, formatters, and stable JSON', () => {
    const csv = toCsv(rows, [
      { key: 'id', header: 'ID' },
      { key: 'amount', header: 'Total', format: (value) => `$${Number(value).toFixed(2)}` },
      { key: 'meta', header: 'Metadata' },
    ]);

    expect(csv).toBe('ID,Total,Metadata\n"row,1",$12.50,"{""a"":1,""b"":2}"');
    expect(stableStringify({ b: 2, a: 1 })).toBe('{"a":1,"b":2}');
  });

  it('writes headers and typed cells to the XLSX sheet', () => {
    const files = unzipSync(buildXlsx([{ Name: 'A & <B>', Total: 12.5, Paid: true, Note: null }]));
    const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);

    expect(sheet).toContain('<c r="B1" t="inlineStr"><is><t xml:space="preserve">Total</t>');
    expect(sheet).toContain('A &amp; &lt;B&gt;');
    expect(sheet).toContain('<c r="B2"><v>12.5</v></c>');
    expect(sheet).toContain('<c r="C2" t="b"><v>1</v></c>');
    expect(sheet).not.toContain('r="D2"');
  });

  it('keeps the order of the columns, and columns with the same header', () => {
    const years = [{ name: 'Rome', now: 3, before: 2, other: 1 }];
    const columns = [
      { key: 'name', header: 'City' },
      { key: 'now', header: '2026' },
      { key: 'before', header: '2025' },
      { key: 'other', header: '2025' },
    ] as const;

    // An object would put the years first, in their own order.
    const table = exportTable(years, [...columns]);
    expect(table).toEqual([
      ['City', '2026', '2025', '2025'],
      ['Rome', 3, 2, 1],
    ]);
    const sheet = strFromU8(unzipSync(buildSheet(table))['xl/worksheets/sheet1.xml']);
    expect(sheet).toContain('<c r="D2"><v>1</v></c>');
    expect(exportRows(years, [...columns])).toEqual([
      { City: 'Rome', '2026': 3, '2025': 2, '2025 (2)': 1 },
    ]);
  });

  it('strips characters that would make the XLSX unreadable', () => {
    const files = unzipSync(buildXlsx([{ Name: 'a\u0000b\uD800c😀' }]));

    expect(strFromU8(files['xl/worksheets/sheet1.xml'])).toContain('>abc😀</t>');
  });

  it('addresses columns past Z', () => {
    const row = Object.fromEntries(Array.from({ length: 28 }, (_, i) => [`h${i}`, i]));
    const files = unzipSync(buildXlsx([row]));

    expect(strFromU8(files['xl/worksheets/sheet1.xml'])).toContain('<c r="AB2"><v>27</v></c>');
  });

  it('downloads XLSX with an xlsx filename', () => {
    let download = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      download = this.download;
    });
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:xlsx'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });

    exportXlsx(rows, 'orders', [{ key: 'amount', header: 'Total' }]);

    expect(download).toBe('orders.xlsx');
  });

  it('downloads JSON with a json filename', () => {
    let download = '';
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const appendChild = document.body.appendChild.bind(document.body);
    vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
      download = (node as HTMLAnchorElement).download;
      return appendChild(node);
    });
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:json'),
    });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });

    exportJson(rows, 'users', [{ key: 'id', header: 'ID' }]);

    expect(download).toBe('users.json');
    expect(click).toHaveBeenCalled();
  });

  it('passes formatted values to PDF export', () => {
    exportPdf(rows, 'report', [
      { key: 'amount', header: 'Total', format: (value) => `$${Number(value).toFixed(2)}` },
    ]);

    expect(mocks.autoTable).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        body: [['$12.50']],
        head: [['Total']],
      }),
    );
    expect(mocks.pdfSave).toHaveBeenCalledWith('report.pdf');
  });
});
