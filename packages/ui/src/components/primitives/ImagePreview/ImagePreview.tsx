import { useMessages } from '@lib/i18n/context';
import { commonText, imagePreviewText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { AlertCircle, RotateCw, X } from 'lucide-react';

import { Spinner } from '../Spinner';

export type ImagePreviewStatus = 'idle' | 'uploading' | 'error';

export type ImagePreviewProps = {
  /** Image source URL or object URL. */
  src: string;
  /** Alt text for the thumbnail. */
  alt?: string;
  /** Optional file name shown as a caption/overlay. */
  name?: string;
  /** Current upload state — drives the overlay and styling. */
  status?: ImagePreviewStatus;
  /** Upload progress 0–100, shown over the thumbnail while `uploading`. */
  progress?: number;
  /** Called when the remove button is clicked. Omit to hide it. */
  onRemove?: () => void;
  /** Called when the retry button is clicked (shown on error). */
  onRetry?: () => void;
  /** Square edge length. Number → px, string → raw CSS size. */
  size?: number | string;
  /** Extra classes for the tile container. */
  className?: string;
};

/**
 * Single image preview tile with remove and retry actions plus uploading/error
 * overlays. Transport-free — the parent owns the object URL and callbacks.
 */
export function ImagePreview({
  src,
  alt = '',
  name,
  status = 'idle',
  progress,
  onRemove,
  onRetry,
  size = 96,
  className,
}: ImagePreviewProps) {
  const t = useMessages('imagePreview', imagePreviewText);
  const common = useMessages('common', commonText);
  const dimension = typeof size === 'number' ? `${size}px` : size;

  return (
    <div
      className={cn(
        'oui:group oui:relative oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)]',
        status === 'error' && 'oui:border-[var(--color-danger-muted)]',
        className,
      )}
      style={{ width: dimension, height: dimension }}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="oui:size-full oui:object-cover"
      />

      {status === 'uploading' ? (
        <div className="oui:absolute oui:inset-0 oui:flex oui:flex-col oui:items-center oui:justify-center oui:gap-1 oui:bg-[var(--color-bg-base)]/65">
          <Spinner size="sm" />
          {progress !== undefined ? (
            <span className="oui:text-[0.625rem] oui:font-medium oui:text-[var(--color-fg-muted)]">
              {Math.round(progress)}%
            </span>
          ) : null}
        </div>
      ) : null}

      {status === 'error' ? (
        <div className="oui:absolute oui:inset-0 oui:flex oui:flex-col oui:items-center oui:justify-center oui:gap-1 oui:bg-[var(--color-danger-subtle)]/80 oui:text-[var(--color-danger-fg)]">
          <AlertCircle className="oui:size-5" />
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="oui:inline-flex oui:items-center oui:gap-1 oui:text-[0.625rem] oui:font-semibold oui:hover:underline oui:focus-visible:outline-none"
            >
              <RotateCw className="oui:size-3" />
              {common.retry}
            </button>
          ) : null}
        </div>
      ) : null}

      {onRemove ? (
        <button
          type="button"
          aria-label={name ? common.removeItem(name) : t.remove}
          onClick={onRemove}
          className="oui:absolute oui:end-1 oui:top-1 oui:inline-flex oui:size-6 oui:items-center oui:justify-center oui:rounded-full oui:bg-[var(--color-bg-base)]/90 oui:text-[var(--color-fg-muted)] oui:opacity-0 oui:shadow-[var(--shadow-sm)] oui:transition-opacity oui:group-hover:opacity-100 oui:hover:text-[var(--color-fg-base)] oui:focus-visible:opacity-100 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
        >
          <X className="oui:size-3.5" />
        </button>
      ) : null}

      {name ? (
        <span className="oui:absolute oui:inset-x-0 oui:bottom-0 oui:truncate oui:bg-gradient-to-t oui:from-black/55 oui:to-transparent oui:px-1.5 oui:py-1 oui:text-[0.625rem] oui:font-medium oui:text-white">
          {name}
        </span>
      ) : null}
    </div>
  );
}
