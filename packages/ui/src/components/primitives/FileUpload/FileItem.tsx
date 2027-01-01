import type { ReactNode } from 'react';

import { useMessages } from '@lib/i18n/context';
import { fileUploadText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { AlertCircle, CheckCircle2, File as FileIcon, RotateCw, X } from 'lucide-react';

import { Spinner } from '../Spinner';

export type FileItemStatus = 'idle' | 'uploading' | 'success' | 'error';

export type FileItemProps = {
  /** File name shown as the primary label. */
  name: string;
  /** Size in bytes. Rendered as a human-readable label. */
  size?: number;
  /** Current upload state — drives the status icon and styling. */
  status?: FileItemStatus;
  /** Upload progress 0–100. Shown as a thin bar when `status` is `uploading`. */
  progress?: number;
  /** Error message shown when `status` is `error`. */
  error?: string;
  /** Leading icon; defaults to a file-type glyph. */
  icon?: ReactNode;
  /** Called when the remove button is clicked. Omit to hide it. */
  onRemove?: () => void;
  /** Called when the retry button is clicked (shown on error). */
  onRetry?: () => void;
  /** Extra classes for the row container. */
  className?: string;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}

/**
 * Reusable file row with name, size, progress, status, and remove/retry
 * actions. Transport-free — the parent owns upload state and callbacks.
 */
export function FileItem({
  name,
  size,
  status = 'idle',
  progress,
  error,
  icon,
  onRemove,
  onRetry,
  className,
}: FileItemProps) {
  const upload = useMessages('fileUpload', fileUploadText);
  return (
    <div
      className={cn(
        'oui:flex oui:items-center oui:gap-3 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2',
        status === 'error' && 'oui:border-[var(--color-danger-muted)]',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="oui:inline-flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-muted)] oui:[&>svg]:size-4"
      >
        {icon ?? <FileIcon />}
      </span>

      <div className="oui:min-w-0 oui:flex-1">
        <div className="oui:flex oui:items-center oui:justify-between oui:gap-2">
          <p className="oui:truncate oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
            {name}
          </p>
          {size !== undefined ? (
            <span className="oui:shrink-0 oui:text-xs oui:text-[var(--color-fg-subtle)]">
              {formatBytes(size)}
            </span>
          ) : null}
        </div>
        {status === 'uploading' && progress !== undefined ? (
          <div
            role="progressbar"
            aria-label={name}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(Math.min(Math.max(progress, 0), 100))}
            className="oui:mt-1.5 oui:h-1 oui:overflow-hidden oui:rounded-full oui:bg-[var(--color-bg-muted)]"
          >
            <div
              className="oui:h-full oui:rounded-full oui:bg-[var(--color-accent)] oui:transition-[width] oui:duration-[var(--motion-base)]"
              style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
            />
          </div>
        ) : null}
        {status === 'error' && error ? (
          <p className="oui:mt-0.5 oui:truncate oui:text-xs oui:text-[var(--color-danger-fg)]">
            {error}
          </p>
        ) : null}
      </div>

      <div className="oui:flex oui:shrink-0 oui:items-center oui:gap-1">
        {status === 'uploading' ? <Spinner size="xs" /> : null}
        {status === 'success' ? (
          <CheckCircle2
            aria-label={upload.uploaded}
            className="oui:size-4 oui:text-[var(--color-success-fg)]"
          />
        ) : null}
        {status === 'error' ? (
          <AlertCircle
            aria-label={upload.failed}
            className="oui:size-4 oui:text-[var(--color-danger-fg)]"
          />
        ) : null}
        {status === 'error' && onRetry ? (
          <button
            type="button"
            aria-label={upload.retryFile(name)}
            onClick={onRetry}
            className="oui:inline-flex oui:size-6 oui:items-center oui:justify-center oui:rounded oui:text-[var(--color-fg-muted)] oui:transition-colors oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            <RotateCw className="oui:size-3.5" />
          </button>
        ) : null}
        {onRemove ? (
          <button
            type="button"
            aria-label={upload.removeFile(name)}
            data-file-remove=""
            onClick={(event) => {
              const button = event.currentTarget;
              const all = [...document.querySelectorAll<HTMLElement>('[data-file-remove]')];
              const index = all.indexOf(button);
              const nextButton = all[index + 1] ?? all[index - 1];
              onRemove();
              // Without this, focus is lost with the row.
              setTimeout(() => {
                if (!button.isConnected && document.activeElement === document.body)
                  nextButton?.focus();
              });
            }}
            className="oui:inline-flex oui:size-6 oui:items-center oui:justify-center oui:rounded oui:text-[var(--color-fg-muted)] oui:transition-colors oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            <X className="oui:size-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
