import { useMessages } from '@lib/i18n/context';
import { comboboxText, commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Check, ChevronDown, Loader2, X } from 'lucide-react';
import { matchSorter } from 'match-sorter';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEventHandler,
  type ReactNode,
  type Ref,
} from 'react';

export type ComboboxOption<T = string> = {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
};

export type ComboboxProps<T = string> = {
  /** Selectable options. */
  options: ComboboxOption<T>[];
  /** Currently selected value, or null. */
  value: T | null;
  /** Called with the chosen value (or null when cleared). */
  onChange: (value: T | null) => void;
  /** Placeholder text for the input when nothing is selected. */
  placeholder?: string;
  /** Message shown when no options match the query. */
  emptyMessage?: string;
  /** Show a loading state (e.g. while fetching options). */
  loading?: boolean;
  /** Called as the user types — use for async/remote filtering. */
  onInputChange?: (q: string) => void;
  /** Custom renderer for an option row. */
  renderOption?: (option: ComboboxOption<T>) => ReactNode;
  /** Control size. */
  size?: 'sm' | 'md';
  /** Disables the input and prevents selection. */
  disabled?: boolean;
  /** Show a clear button to reset the selection. */
  clearable?: boolean;
  /** Form field name for the underlying input. */
  name?: string;
  /** Explicit id for the input. */
  id?: string;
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
  /** Extra classes for the combobox container. */
  className?: string;
};

function isSameValue<T>(a: T | null, b: T) {
  return Object.is(a, b);
}

export function Combobox<T = string>({
  options,
  value,
  onChange,
  placeholder,
  emptyMessage: emptyMessageProp,
  loading,
  onInputChange,
  renderOption,
  size = 'md',
  disabled,
  clearable = true,
  name,
  id,
  required,
  invalid,
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  onBlur,
  onFocus,
  className,
  inputRef,
}: ComboboxProps<T> & {
  /** Ref forwarded to the underlying text input. */
  inputRef?: Ref<HTMLInputElement>;
}) {
  const t = useMessages('common', commonText);
  const combobox = useMessages('combobox', comboboxText);
  const emptyMessage = emptyMessageProp ?? t.noResults;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => isSameValue(value, option.value));
  const filtered = useMemo(
    () => (query ? matchSorter(options, query, { keys: ['label', 'description'] }) : options),
    [options, query],
  );
  const inputValue = open ? query : (selected?.label ?? '');
  const listboxId = id ? `${id}-listbox` : undefined;
  const optionId = (index: number) => (id ? `${id}-option-${String(index)}` : undefined);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  return (
    <div ref={rootRef} className={cn('oui:relative', className)}>
      <div className="oui:relative">
        <input
          ref={inputRef}
          id={id}
          name={name}
          value={inputValue}
          disabled={disabled}
          required={required}
          aria-required={required ? true : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={ariaDescribedBy}
          aria-label={ariaLabel}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          onBlur={onBlur}
          onFocus={(event) => {
            if (!disabled) setOpen(true);
            onFocus?.(event);
          }}
          onChange={(event) => {
            if (disabled) return;
            setQuery(event.target.value);
            onInputChange?.(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => Math.max(index - 1, 0));
            }
            if (event.key === 'Enter' && open && activeIndex >= 0 && filtered[activeIndex]) {
              event.preventDefault();
              onChange(filtered[activeIndex].value);
              setOpen(false);
              setQuery('');
              setActiveIndex(-1);
            }
            if (event.key === 'Escape') {
              setOpen(false);
              setQuery('');
              setActiveIndex(-1);
            }
          }}
          className={cn(
            'oui:block oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:pe-16 oui:text-[var(--color-fg-base)]',
            'oui:placeholder:text-[var(--color-fg-subtle)] oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:focus:outline-none',
            'oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus:ring-[var(--color-danger)]/15',
            size === 'sm' ? 'oui:h-8 oui:px-2 oui:text-xs' : 'oui:h-9 oui:px-3 oui:text-sm',
          )}
        />
        <div className="oui:absolute oui:inset-y-0 oui:end-1 oui:flex oui:items-center oui:gap-1">
          {loading ? (
            <Loader2 className="oui:size-4 oui:animate-spin oui:text-[var(--color-fg-subtle)]" />
          ) : null}
          {clearable && value !== null ? (
            <button
              type="button"
              aria-label={t.clear}
              onClick={() => {
                onChange(null);
                setQuery('');
              }}
              className="oui:rounded oui:p-1.5 oui:text-[var(--color-fg-subtle)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
            >
              <X className="oui:size-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            aria-label={combobox.toggle}
            disabled={disabled}
            onClick={() => {
              setOpen((next) => !next);
              setActiveIndex(-1);
            }}
            className="oui:rounded oui:p-1 oui:text-[var(--color-fg-subtle)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            <ChevronDown className="oui:size-4" />
          </button>
        </div>
      </div>
      {open ? (
        <div
          id={listboxId}
          role="listbox"
          className="oui:absolute oui:z-[9997] oui:mt-1 oui:max-h-64 oui:w-full oui:overflow-auto oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]"
        >
          {filtered.length === 0 ? (
            <div className="oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-subtle)]">
              {emptyMessage}
            </div>
          ) : (
            filtered.map((option, index) => (
              <button
                key={String(option.value)}
                id={optionId(index)}
                type="button"
                role="option"
                disabled={option.disabled}
                aria-selected={isSameValue(value, option.value)}
                className={cn(
                  'oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2.5 oui:py-2 oui:text-start oui:text-sm oui:disabled:opacity-45',
                  isSameValue(value, option.value) && 'oui:bg-[var(--color-accent)]/10',
                  index === activeIndex
                    ? 'oui:bg-[var(--color-bg-muted)]'
                    : 'oui:hover:bg-[var(--color-bg-muted)]',
                )}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onChange(option.value);
                  setQuery('');
                  setOpen(false);
                  setActiveIndex(-1);
                }}
              >
                {option.icon}
                <span className="oui:min-w-0 oui:flex-1">
                  {renderOption ? (
                    renderOption(option)
                  ) : (
                    <span className="oui:block oui:truncate">{option.label}</span>
                  )}
                  {option.description ? (
                    <span className="oui:block oui:truncate oui:text-xs oui:text-[var(--color-fg-subtle)]">
                      {option.description}
                    </span>
                  ) : null}
                </span>
                {isSameValue(value, option.value) ? (
                  <Check className="oui:size-4 oui:text-[var(--color-accent)]" />
                ) : null}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
