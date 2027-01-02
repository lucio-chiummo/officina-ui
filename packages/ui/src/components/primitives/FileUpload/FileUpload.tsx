import { useFieldLabel } from '@lib/fieldLabel';
import { useMessages } from '@lib/i18n/context';
import { fileUploadText } from '@lib/i18n/messages';
import { useFieldsetDisabled } from '@lib/useFieldsetDisabled';
import { cn } from '@lib/utils/cn';
import { forwardRef, useId, useMemo, useRef, type RefObject, type FocusEventHandler } from 'react';
import { useDropzone, type DropzoneOptions } from 'react-dropzone';

import { composeRefs } from '../_internal/floating';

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
  /** Form field name. The form sends the accepted files of the last choice or drop. */
  name?: string;
  /** Marks the underlying file input as required for native form validation. */
  required?: boolean;
  /** Shows the field as invalid. Describe the error with `aria-describedby`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  onFocus?: FocusEventHandler<HTMLDivElement>;
};

/** Gives a form the accepted files: it does not get dropped ones, and would send rejected ones. */
function keepForForm(input: RefObject<HTMLInputElement | null>, files: File[], isDrop: boolean) {
  // A drop that is rejected leaves the files of before.
  if (!input.current || (isDrop && files.length === 0) || typeof DataTransfer === 'undefined') {
    return;
  }
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.current.files = transfer.files;
}

/** The ref goes to the drop zone. */
export const FileUpload = forwardRef<HTMLDivElement, FileUploadProps>(function FileUpload(
  {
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
    'aria-labelledby': labelledBy,
    onBlur,
    onFocus,
    disabled,
    ...dropzone
  },
  ref,
) {
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const t = useMessages('fileUpload', fileUploadText);
  const activeLabel = activeLabelProp ?? t.drop;
  const ariaLabel = ariaLabelProp ?? t.label;
  const label = labelProp ?? t.prompt;
  const hintId = useId();
  const describedBy = [hint ? hintId : '', ariaDescribedBy].filter(Boolean).join(' ');
  const ownRef = useRef<HTMLDivElement>(null);
  const isFieldsetDisabled = useFieldsetDisabled(ownRef);
  const isDisabled = isFieldsetDisabled || Boolean(disabled);
  const { getRootProps, getInputProps, inputRef, rootRef, isDragActive } = useDropzone({
    ...dropzone,
    disabled: isDisabled,
    onDrop: (files, _, event) => {
      keepForForm(inputRef, files, 'dataTransfer' in event);
      if (files.length > 0) onFiles(files);
    },
  });

  // Not ours alone: react-dropzone needs its own for the keyboard.
  const setRef = useMemo(
    () => composeRefs<HTMLDivElement>(rootRef as RefObject<HTMLDivElement | null>, ownRef, ref),
    [rootRef, ref],
  );

  return (
    <>
      {/* The drop zone is the control people reach: naming both would announce it twice. */}
      <input {...getInputProps({ name, required, disabled: isDisabled, 'aria-hidden': true })} />
      <div
        {...getRootProps({ onBlur, onFocus, ref: setRef })}
        id={id}
        role="button"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelProp ? undefined : ariaLabelledBy}
        aria-describedby={describedBy || undefined}
        aria-disabled={isDisabled ? true : undefined}
        className={cn(
          'oui:flex oui:cursor-pointer oui:flex-col oui:items-center oui:justify-center oui:gap-2 oui:rounded-lg oui:border-2 oui:border-dashed oui:p-8 oui:text-center oui:transition-colors',
          isDragActive
            ? 'oui:border-[var(--color-accent)] oui:bg-[var(--color-accent-subtle)]'
            : 'oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:hover:border-[var(--color-fg-subtle)]',
          invalid && 'oui:border-[var(--color-danger)]',
          isDisabled && 'oui:cursor-not-allowed oui:opacity-50',
          className,
        )}
      >
        <span aria-hidden="true" className="oui:text-2xl oui:text-[var(--color-fg-subtle)]">
          ↑
        </span>
        <p className="oui:max-w-full oui:text-sm oui:text-[var(--color-fg-muted)]">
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
});
