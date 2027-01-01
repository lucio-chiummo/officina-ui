import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { X } from 'lucide-react';
import { forwardRef, useState, type FocusEventHandler } from 'react';

export type TagInputProps = {
  /** Current list of tags. */
  value: string[];
  /** Called with the updated tag list on add/remove. */
  onChange: (value: string[]) => void;
  placeholder?: string;
  /** Maximum number of tags allowed. */
  maxTags?: number;
  /** Pattern that splits typed input into tags (e.g. comma/space). */
  delimiter?: RegExp;
  /** Validate a candidate tag; return an error string to reject it. */
  validate?: (tag: string) => string | null;
  /** Autocomplete suggestions offered while typing. */
  suggestions?: string[];
  className?: string;
  /** Element id, applied to the underlying text input. */
  id?: string;
  /** Form field name, for native form submission / form libraries. */
  name?: string;
  disabled?: boolean;
  /** Marks the field as required for validation styling and `aria-required`. */
  required?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Accessible name, when no `<label>` points at the input through `id`. */
  'aria-label'?: string;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
};

export const TagInput = forwardRef<HTMLInputElement, TagInputProps>(function TagInput(
  {
    value,
    onChange,
    placeholder,
    maxTags,
    delimiter = /[,;\n\t]/,
    validate,
    suggestions = [],
    className,
    id,
    name,
    disabled,
    required,
    invalid,
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    onBlur,
    onFocus,
  },
  ref,
) {
  const t = useMessages('common', commonText);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const add = (raw: string) => {
    const tag = raw.trim();
    if (!tag || value.includes(tag) || (maxTags && value.length >= maxTags)) return;
    const nextError = validate?.(tag) ?? null;
    setError(nextError);
    if (!nextError) {
      onChange([...value, tag]);
      setInput('');
    }
  };
  return (
    <div className={className}>
      <div
        className={cn(
          'oui:flex oui:min-h-9 oui:w-full oui:flex-wrap oui:items-center oui:gap-1 oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-2 oui:py-1 oui:focus-within:border-[var(--color-accent)] oui:focus-within:ring-3 oui:focus-within:ring-[var(--color-accent)]/15',
          invalid && 'oui:border-[var(--color-danger)]',
          disabled && 'oui:cursor-not-allowed oui:opacity-50',
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="oui:inline-flex oui:h-7 oui:items-center oui:gap-1.5 oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:px-2.5 oui:text-sm oui:text-[var(--color-fg-base)]"
          >
            <span className="oui:truncate">{tag}</span>
            <button
              type="button"
              aria-label={t.removeItem(tag)}
              disabled={disabled}
              onClick={() => onChange(value.filter((item) => item !== tag))}
              className="oui:inline-flex oui:size-5 oui:items-center oui:justify-center oui:rounded-full oui:text-[var(--color-fg-muted)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-black/10 oui:hover:text-[var(--color-fg-base)] oui:disabled:cursor-not-allowed"
            >
              <X className="oui:size-3.5" />
            </button>
          </span>
        ))}
        <input
          ref={ref}
          id={id}
          name={name}
          value={input}
          disabled={disabled}
          required={required}
          aria-required={required ? true : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={ariaDescribedBy}
          aria-label={ariaLabel}
          placeholder={value.length ? undefined : placeholder}
          onChange={(event) => {
            const next = event.target.value;
            if (delimiter.test(next)) add(next.replace(delimiter, ''));
            else setInput(next);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              add(input);
            }
            if (event.key === 'Backspace' && !input) onChange(value.slice(0, -1));
          }}
          onBlur={onBlur}
          onFocus={onFocus}
          className="oui:min-w-24 oui:flex-1 oui:bg-transparent oui:text-sm oui:outline-none oui:placeholder:text-[var(--color-fg-subtle)] oui:disabled:cursor-not-allowed"
        />
      </div>
      {suggestions.length > 0 && input ? (
        <div className="oui:mt-1 oui:flex oui:flex-wrap oui:gap-1">
          {suggestions
            .filter((item) => item.toLowerCase().includes(input.toLowerCase()))
            .slice(0, 5)
            .map((item) => (
              <button
                key={item}
                type="button"
                disabled={disabled}
                onClick={() => add(item)}
                className="oui:inline-flex oui:h-6 oui:cursor-pointer oui:items-center oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:px-2 oui:text-xs oui:font-medium oui:text-[var(--color-fg-base)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-accent-subtle)] oui:hover:text-[var(--color-accent)] oui:disabled:cursor-not-allowed oui:disabled:opacity-50"
              >
                {item}
              </button>
            ))}
        </div>
      ) : null}
      {error ? (
        <p className="oui:mt-1 oui:text-xs oui:text-[var(--color-danger-fg)]">{error}</p>
      ) : null}
    </div>
  );
});
