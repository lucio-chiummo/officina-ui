import { FormValue } from '@lib/FormValue';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { isComposing } from '@lib/keyboard';
import { useActiveOption } from '@lib/useActiveOption';
import { useEscape } from '@lib/useEscape';
import { cn } from '@lib/utils/cn';
import { X } from 'lucide-react';
import { forwardRef, useId, useRef, useState, type FocusEventHandler } from 'react';

import { composeRefs } from '../_internal/floating';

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
  /** Form field name. The form sends one entry for each tag. */
  name?: string;
  disabled?: boolean;
  /** Marks the field as required for validation styling and `aria-required`. */
  required?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  /** Accessible name, when no `<label>` points at the input through `id`. */
  'aria-label'?: string;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
};

export const TagInput = forwardRef<HTMLInputElement, TagInputProps>(function TagInput(
  {
    value: valueProp,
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
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    onBlur,
    onFocus,
  },
  ref,
) {
  // Form libraries give nothing for a field without a default value.
  const value = (valueProp as string[] | null | undefined) ?? [];
  const t = useMessages('common', commonText);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const matches =
    input && !isDismissed && !disabled
      ? suggestions
          .filter(
            (item) => item.toLowerCase().includes(input.toLowerCase()) && !value.includes(item),
          )
          .slice(0, 5)
      : [];
  const active = useActiveOption(
    matches.map((label) => ({ label })),
    matches.length > 0,
  );
  useEscape(matches.length > 0, () => setIsDismissed(true));
  const add = (raw: string) => {
    const tag = raw.trim();
    if (!tag || value.includes(tag) || (maxTags && value.length >= maxTags)) return;
    const nextError = validate?.(tag) ?? null;
    setError(nextError);
    if (!nextError) {
      onChange([...value, tag]);
      setInput('');
      active.setIndex(-1);
    }
  };
  /** The tags in a text with delimiters in it, or null when it has none. */
  const split = (text: string) => {
    // Not String.split, which also returns the groups of the pattern.
    const every = new RegExp(delimiter.source, `${delimiter.flags.replace(/[gy]/g, '')}g`);
    const separator = every.exec(text)?.[0];
    if (separator === undefined) return null;
    const tags = text.replace(every, '\0').split('\0');
    return { separator, tags: tags.map((tag) => tag.trim()).filter(Boolean) };
  };
  const addSplit = ({ separator, tags }: NonNullable<ReturnType<typeof split>>) => {
    const next = [...value];
    const left: string[] = [];
    let firstError: string | null = null;
    for (const tag of tags) {
      if (next.includes(tag)) continue;
      const tagError = validate?.(tag) ?? null;
      firstError ??= tagError;
      if (tagError || (maxTags && next.length >= maxTags)) left.push(tag);
      else next.push(tag);
    }
    setError(firstError);
    if (next.length > value.length) onChange(next);
    // What could not be added stays in the field, to correct.
    setInput(left.join(separator));
  };
  return (
    <div className={className}>
      <FormValue name={name} values={value} disabled={disabled} />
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
            className="oui:inline-flex oui:h-7 oui:max-w-full oui:items-center oui:gap-1.5 oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:px-2.5 oui:text-sm oui:text-[var(--color-fg-base)]"
          >
            <span className="oui:truncate">{tag}</span>
            <button
              type="button"
              aria-label={t.removeItem(tag)}
              disabled={disabled}
              onClick={() => {
                onChange(value.filter((item) => item !== tag));
                // The button goes away.
                inputRef.current?.focus();
              }}
              className="oui:inline-flex oui:size-5 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:text-[var(--color-fg-muted)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-black/10 oui:hover:text-[var(--color-fg-base)] oui:disabled:cursor-not-allowed"
            >
              <X className="oui:size-3.5" />
            </button>
          </span>
        ))}
        <input
          ref={composeRefs(ref, inputRef)}
          {...(suggestions.length > 0 && {
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-expanded': matches.length > 0,
            'aria-controls': active.controls,
            'aria-activedescendant': active.activeId,
          })}
          id={id}
          value={input}
          disabled={disabled}
          // The browser only sees this field, which is empty once the tags are there.
          required={required && value.length === 0}
          aria-required={(required ?? ariaRequired) ? true : undefined}
          aria-invalid={invalid || error ? true : undefined}
          aria-describedby={cn(ariaDescribedBy, error && errorId) || undefined}
          aria-label={ariaLabel}
          placeholder={value.length ? undefined : placeholder}
          onChange={(event) => {
            const next = event.target.value;
            setIsDismissed(false);
            // It was about the text of before.
            setError(null);
            active.setIndex(-1);
            const parts = split(next);
            if (parts) addSplit(parts);
            else setInput(next);
          }}
          onPaste={(event) => {
            const text = event.clipboardData.getData('text').replace(/\r\n?/g, '\n');
            // A text field drops line breaks, which would join the tags on each side.
            if (!text.includes('\n')) return;
            const { selectionStart, selectionEnd } = event.currentTarget;
            const parts = split(
              input.slice(0, selectionStart ?? input.length) +
                text +
                input.slice(selectionEnd ?? input.length),
            );
            if (!parts) return;
            event.preventDefault();
            addSplit(parts);
          }}
          onKeyDown={(event) => {
            if (isComposing(event)) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              add(matches[active.index] ?? input);
            }
            if (matches.length > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
              event.preventDefault();
              active.move(event.key === 'ArrowDown' ? 1 : -1);
            }
            if (event.key === 'Backspace' && !input) onChange(value.slice(0, -1));
          }}
          onBlur={onBlur}
          onFocus={onFocus}
          className="oui:min-w-24 oui:flex-1 oui:bg-transparent oui:text-sm oui:outline-none oui:placeholder:text-[var(--color-fg-subtle)] oui:disabled:cursor-not-allowed"
        />
      </div>
      {matches.length > 0 ? (
        <div
          id={active.listId}
          role="listbox"
          aria-label={t.options}
          className="oui:mt-1 oui:flex oui:flex-wrap oui:gap-1"
        >
          {matches.map((item, index) => (
            <button
              key={item}
              type="button"
              id={active.optionId(index)}
              role="option"
              aria-selected={index === active.index}
              tabIndex={-1}
              // Focus stays in the field.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => add(item)}
              className="oui:inline-flex oui:h-6 oui:cursor-pointer oui:items-center oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:px-2 oui:text-xs oui:font-medium oui:text-[var(--color-fg-base)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-accent-subtle)] oui:hover:text-[var(--color-accent)] oui:aria-selected:bg-[var(--color-accent-subtle)] oui:aria-selected:text-[var(--color-accent)]"
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="oui:mt-1 oui:text-xs oui:text-[var(--color-danger-fg)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
});
