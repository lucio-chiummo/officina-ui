import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Search, X } from 'lucide-react';
import { forwardRef, useEffect, useRef, type InputHTMLAttributes } from 'react';
import { useDebouncedCallback } from 'use-debounce';

export type SearchInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  /** Current query string. */
  value: string;
  /** Called on every keystroke with the new query. */
  onChange: (value: string) => void;
  /** Called after `debounceMs` of inactivity — ideal for firing searches. */
  onDebouncedChange?: (value: string) => void;
  /** Debounce window for `onDebouncedChange`, in ms. */
  debounceMs?: number;
  /** Show a clear (×) button when there is a value. */
  showClear?: boolean;
  /** Accessible label for the clear button. */
  clearLabel?: string;
  /** Mark the field invalid for validation styling. */
  invalid?: boolean;
};

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  {
    value: valueProp,
    onChange,
    onDebouncedChange,
    debounceMs = 200,
    showClear = true,
    clearLabel: clearLabelProp,
    className,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid === true || ariaInvalid === 'true',
    ...props
  },
  ref,
) {
  // Form libraries give nothing for an empty field, and React would leave the old text in it.
  const value = (valueProp as string | null | undefined) ?? '';
  const t = useMessages('common', commonText);
  const clearLabel = clearLabelProp ?? t.clear;
  const debounced = useDebouncedCallback((next: string) => onDebouncedChange?.(next), debounceMs);
  useEffect(() => {
    debounced(value);
  }, [debounced, value]);
  const wrapperRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={wrapperRef} className={cn('oui:relative', className)}>
      <Search className="oui:pointer-events-none oui:absolute oui:start-3 oui:top-1/2 oui:size-4 oui:-translate-y-1/2 oui:text-[var(--color-fg-subtle)]" />
      <input
        ref={ref}
        data-density-control="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid ? true : undefined}
        className={cn(
          'oui:block oui:h-9 oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:ps-9 oui:pe-9 oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:outline-none oui:placeholder:text-[var(--color-fg-subtle)] oui:focus:border-[var(--color-accent)] oui:focus:ring-2 oui:focus:ring-[var(--color-accent)]/20',
          'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
          invalid &&
            'oui:border-[var(--color-danger)] oui:focus:border-[var(--color-danger)] oui:focus:ring-[var(--color-danger)]',
        )}
        {...props}
      />
      {showClear && value && !props.disabled && !props.readOnly ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange('');
            // The button disappears: without this, focus would be lost.
            wrapperRef.current?.querySelector('input')?.focus();
          }}
          className="oui:absolute oui:end-2 oui:top-1/2 oui:-translate-y-1/2 oui:rounded oui:p-1 oui:text-[var(--color-fg-subtle)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)]"
        >
          <X className="oui:size-4" />
        </button>
      ) : null}
    </div>
  );
});
