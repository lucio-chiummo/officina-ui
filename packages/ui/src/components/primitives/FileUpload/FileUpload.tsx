import { useMessages } from '@lib/i18n/context';
import { fileUploadText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { useId, type FocusEventHandler } from 'react';
import { useDropzone, type DropzoneOptions } from 'react-dropzone';

export type FileUploadProps = Omit<DropzoneOptions, 'onDrop'> & {
  /** Called with the accepted files. Not called when every file was rejected. */
  onFiles: (files: File[]) => void;
  /** Text shown while files are dragged over the zone. */
  activeLabel?: string;
  /** Name of the zone for screen readers. */
  ariaLabel?: string;
  /** Line under the label, for example the accepted types and sizes. */
  hint?: string;
  /** Text that asks for files. */
  label?: string;
  className?: string;
  /** Element id, applied to the focusable drop zone. */
  id?: string;
  /** Form field name, applied to the underlying file input. */
  name?: string;
  /** Marks the underlying file input as required for native form validation. */
  required?: boolean;
  /** Shows the field as invalid. Describe the error with `aria-describedby`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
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
  'aria-invalid': ariaInvalid,
  invalid = ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  onBlur,
  onFocus,
  ...dropzone
}: FileUploadProps) {
  const t = useMessages('fileUpload', fileUploadText);
  const activeLabel = activeLabelProp ?? t.drop;
  const ariaLabel = ariaLabelProp ?? t.label;
  const label = labelProp ?? t.prompt;
  const hintId = useId();
  const describedBy = [hint ? hintId : '', ariaDescribedBy].filter(Boolean).join(' ');
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    ...dropzone,
    onDrop: (files) => {
      if (files.length > 0) onFiles(files);
    },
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
        aria-describedby={describedBy || undefined}
        aria-disabled={dropzone.disabled ? true : undefined}
        className={cn(
          'oui:flex oui:cursor-pointer oui:flex-col oui:items-center oui:justify-center oui:gap-2 oui:rounded-lg oui:border-2 oui:border-dashed oui:p-8 oui:text-center oui:transition-colors',
          isDragActive
            ? 'oui:border-[var(--color-accent)] oui:bg-[var(--color-accent-subtle)]'
            : 'oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:hover:border-[var(--color-fg-subtle)]',
          invalid && 'oui:border-[var(--color-danger)]',
          dropzone.disabled && 'oui:cursor-not-allowed oui:opacity-50',
          className,
        )}
      >
        <span aria-hidden="true" className="oui:text-2xl oui:text-[var(--color-fg-subtle)]">
          ↑
        </span>
        <p className="oui:text-sm oui:text-[var(--color-fg-muted)]">
          {isDragActive ? activeLabel : label}
        </p>
        {hint ? (
          <p id={hintId} className="oui:text-xs oui:text-[var(--color-fg-muted)]">
            {hint}
          </p>
        ) : null}
      </div>
    </>
  );
}
