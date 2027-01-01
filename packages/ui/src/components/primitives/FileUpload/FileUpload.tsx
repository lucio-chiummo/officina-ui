import type { FocusEventHandler } from 'react';

import { useMessages } from '@lib/i18n/context';
import { fileUploadText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { useDropzone, type DropzoneOptions } from 'react-dropzone';

export type FileUploadProps = Omit<DropzoneOptions, 'onDrop'> & {
  onFiles: (files: File[]) => void;
  activeLabel?: string;
  ariaLabel?: string;
  hint?: string;
  label?: string;
  className?: string;
  /** Element id, applied to the focusable drop zone. */
  id?: string;
  /** Form field name, applied to the underlying file input. */
  name?: string;
  /** Marks the underlying file input as required for native form validation. */
  required?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  onFocus?: FocusEventHandler<HTMLDivElement>;
};

export function FileUpload({
  onFiles,
  activeLabel: activeLabelProp,
  ariaLabel: ariaLabelProp,
  hint,
  label: labelProp,
  className,
  id,
  name,
  required,
  invalid,
  'aria-describedby': ariaDescribedBy,
  onBlur,
  onFocus,
  ...dropzone
}: FileUploadProps) {
  const t = useMessages('fileUpload', fileUploadText);
  const activeLabel = activeLabelProp ?? t.drop;
  const ariaLabel = ariaLabelProp ?? t.label;
  const label = labelProp ?? t.prompt;
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    ...dropzone,
    onDrop: onFiles,
  });

  return (
    <>
      {/* The drop zone is the control people reach: naming both would announce it twice. */}
      <input {...getInputProps({ name, required, 'aria-hidden': true })} />
      <div
        {...getRootProps({ onBlur, onFocus })}
        id={id}
        role="button"
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        className={cn(
          'oui:flex oui:cursor-pointer oui:flex-col oui:items-center oui:justify-center oui:gap-2 oui:rounded-lg oui:border-2 oui:border-dashed oui:p-8 oui:text-center oui:transition-colors',
          isDragActive
            ? 'oui:border-[var(--color-accent)] oui:bg-[var(--color-accent-subtle)]'
            : 'oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:hover:border-[var(--color-fg-subtle)]',
          invalid && 'oui:border-[var(--color-danger)]',
          className,
        )}
      >
        <span aria-hidden="true" className="oui:text-2xl oui:text-[var(--color-fg-subtle)]">
          ↑
        </span>
        <p className="oui:text-sm oui:text-[var(--color-fg-muted)]">
          {isDragActive ? activeLabel : label}
        </p>
        {hint ? <p className="oui:text-xs oui:text-[var(--color-fg-muted)]">{hint}</p> : null}
      </div>
    </>
  );
}
