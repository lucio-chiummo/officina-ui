import type { ReactNode } from 'react';

import { Button } from '@officina/ui/button';
import { Dropdown } from '@officina/ui/dropdown';
import { dataTableText, useMessages, useOptionalTranslation } from '@officina/ui/internal';
import { Download, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';

import type { ExportColumn } from '../export/types';

import { exportJson } from '../export/json';
import { downloadCsv, toCsv } from './csv';

export type ExportFormat = 'csv' | 'xlsx' | 'json' | 'pdf';

type ExportToolbarProps<T extends object> = {
  /** Rows to export. */
  data: T[];
  /** Base filename (without extension) for the downloaded file. */
  filename: string;
  /** Export formats to offer (e.g. CSV, JSON). */
  formats: ExportFormat[];
  /** Column definitions controlling which fields and headers are exported. */
  columns: ExportColumn<T>[];
};

const iconClassName = 'oui:size-4';

const defaultFormatLabels: Record<ExportFormat, string> = {
  csv: 'CSV',
  xlsx: 'Excel',
  json: 'JSON',
  pdf: 'PDF',
};

export function ExportToolbar<T extends object>({
  data,
  filename,
  formats,
  columns,
}: ExportToolbarProps<T>) {
  const t = useOptionalTranslation();
  const text = useMessages('dataTable', dataTableText);
  const [problem, setProblem] = useState<'exportFailed' | 'pdfLetters' | null>(null);
  const disabled = !data.length || !columns.length;

  // The PDF and Excel writers load on first use, so apps that never export do
  // not download them.
  const load = (writer: Promise<void>) => {
    setProblem(null);
    writer.catch((error: unknown) =>
      setProblem(
        error instanceof Error && error.name === 'PdfLettersError' ? 'pdfLetters' : 'exportFailed',
      ),
    );
  };
  const handlers: Record<ExportFormat, () => void> = {
    csv: () => downloadCsv(`${filename}.csv`, toCsv(data, columns)),
    json: () => exportJson(data, filename, columns),
    pdf: () =>
      load(import('../export/pdf').then(({ exportPdf }) => exportPdf(data, filename, columns))),
    xlsx: () =>
      load(import('../export/xlsx').then(({ exportXlsx }) => exportXlsx(data, filename, columns))),
  };

  const icons: Record<ExportFormat, ReactNode> = {
    csv: <FileText className={iconClassName} aria-hidden="true" />,
    json: <FileJson className={iconClassName} aria-hidden="true" />,
    pdf: <FileText className={iconClassName} aria-hidden="true" />,
    xlsx: <FileSpreadsheet className={iconClassName} aria-hidden="true" />,
  };

  return (
    <>
      <Dropdown
        trigger={
          <Button size="sm" variant="secondary" disabled={disabled}>
            <Download className="oui:size-4" aria-hidden="true" />
            {t('dataTable.export', 'Export')}
          </Button>
        }
        sections={[
          {
            items: formats.map((format) => ({
              disabled,
              icon: icons[format],
              label: t(`dataTable.exportFormats.${format}`, defaultFormatLabels[format]),
              onClick: handlers[format],
            })),
          },
        ]}
      />
      {problem ? (
        <span role="alert" className="oui:text-xs oui:text-[var(--color-danger-fg)]">
          {text[problem]}
        </span>
      ) : null}
    </>
  );
}
