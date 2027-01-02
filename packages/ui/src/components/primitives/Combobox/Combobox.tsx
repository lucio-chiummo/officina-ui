import { activeOptionClass } from '@lib/activeOption';
import { FormValue } from '@lib/FormValue';
import { useMessages } from '@lib/i18n/context';
import { comboboxText, commonText } from '@lib/i18n/messages';
import { isComposing, keepKey } from '@lib/keyboard';
import { useActiveOption } from '@lib/useActiveOption';
import { cn } from '@lib/utils/cn';
import { Check, ChevronDown, Loader2, X } from 'lucide-react';
import { matchSorter } from 'match-sorter';
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { composeRefs } from '../_internal/floating';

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
  /**
   * Control size.
   * @default md
   */
  size?: 'sm' | 'md';
  /** Disables the input and prevents selection. */
  disabled?: boolean;
  /**
   * Show a clear button to reset the selection.
   * @default true
   */
  clearable?: boolean;
  /** Form field name. The form sends the value of the option, not its label. */
  name?: string;
  /** Explicit id for the input. */
  id?: string;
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
  /** Extra classes for the combobox container. */
  className?: string;
};

type InternalProps<T> = {
  /** Ref forwarded to the underlying text input. */
  inputRef?: Ref<HTMLInputElement>;
  /** The option of `value`, for when `options` does not have it. */
  selectedOption?: ComboboxOption<T> | undefined;
  /**
   * Whether typing narrows `options`. Off when they already are the answer to the query.
   * @default true
   */
  isFiltered?: boolean;
  /** Called when the typed text goes away without typing, as the list closes. */
  onQueryReset?: (() => void) | undefined;
};

function isSameValue<T>(a: T | null, b: T) {
  return Object.is(a, b);
}

function ComboboxInner<T = string>(
  {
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
    'aria-required': ariaRequired,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    onBlur,
    onFocus,
    className,
    inputRef,
    selectedOption,
    isFiltered = true,
    onQueryReset,
  }: ComboboxProps<T> & InternalProps<T>,
  ref: Ref<HTMLInputElement>,
) {
  const t = useMessages('common', commonText);
  const combobox = useMessages('combobox', comboboxText);
  const emptyMessage = emptyMessageProp ?? t.noResults;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const setRef = useMemo(() => composeRefs(ref, inputRef), [ref, inputRef]);
  const selected =
    options.find((option) => isSameValue(value, option.value)) ??
    (selectedOption && isSameValue(value, selectedOption.value) ? selectedOption : undefined);
  const filtered = useMemo(
    () =>
      query && isFiltered
        ? matchSorter(options, query, { keys: ['label', 'description'] })
        : options,
    [options, query, isFiltered],
  );
  const inputValue = open ? query : (selected?.label ?? '');
  const active = useActiveOption(filtered, open, id);
  const { setIndex: setActiveIndex } = active;
  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
    setQuery('');
    onQueryReset?.();
  }, [setActiveIndex, onQueryReset]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [close]);

  return (
    <div
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      className={cn('oui:relative', className)}
    >
      <div className="oui:relative">
        <input
          ref={setRef}
          id={id}
          value={inputValue}
          disabled={disabled}
          // The text is empty while the list is open, also when an option is chosen.
          required={required && (value === null || value === undefined)}
          aria-required={(required ?? ariaRequired) ? true : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={ariaDescribedBy}
          aria-label={ariaLabel}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={active.controls}
          aria-activedescendant={active.activeId}
          onBlur={onBlur}
          onFocus={(event) => {
            if (!disabled) setOpen(true);
            onFocus?.(event);
          }}
          // A click opens it again after an option was picked, when focus is there already.
          onClick={() => setOpen(true)}
          onChange={(event) => {
            if (disabled) return;
            setQuery(event.target.value);
            onInputChange?.(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={(event) => {
            if (disabled || isComposing(event)) return;
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              active.move(1);
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              active.move(-1);
            }
            const option = filtered[active.index];
            if (event.key === 'Enter' && active.isUsable && option) {
              event.preventDefault();
              onChange(option.value);
              close();
            }
            if (event.key === 'Escape' && open) {
              keepKey(event);
              close();
            }
          }}
          className={cn(
            'oui:block oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:pe-16 oui:text-[var(--color-fg-base)]',
            'oui:placeholder:text-[var(--color-fg-subtle)] oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:focus:outline-none',
            'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
            'oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus:ring-2 oui:aria-[invalid=true]:focus:ring-[var(--color-danger)]',
            size === 'sm' ? 'oui:h-8 oui:px-2 oui:text-xs' : 'oui:h-9 oui:px-3 oui:text-sm',
          )}
        />
        <div className="oui:absolute oui:inset-y-0 oui:end-1 oui:flex oui:items-center oui:gap-1">
          {loading ? (
            <Loader2 className="oui:size-4 oui:animate-spin oui:text-[var(--color-fg-subtle)]" />
          ) : null}
          {clearable && value !== null && value !== undefined && !disabled ? (
            <button
              type="button"
              aria-label={t.clear}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                // The button goes away: with the keyboard, focus would be lost.
                if (document.activeElement === event.currentTarget) {
                  rootRef.current?.querySelector('input')?.focus();
                }
                onChange(null);
                setQuery('');
                onQueryReset?.();
              }}
              className="oui:rounded oui:p-1.5 oui:text-[var(--color-fg-subtle)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
            >
              <X className="oui:size-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            aria-label={combobox.toggle}
            // The field opens the list too, so this is for the mouse only.
            tabIndex={-1}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (open) close();
              else {
                setOpen(true);
                rootRef.current?.querySelector('input')?.focus();
              }
            }}
            className="oui:rounded oui:p-1 oui:text-[var(--color-fg-subtle)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:enabled:hover:text-[var(--color-fg-base)] oui:disabled:cursor-not-allowed oui:disabled:opacity-50"
          >
            <ChevronDown className="oui:size-4" />
          </button>
        </div>
      </div>
      {open ? (
        <div
          role="presentation"
          // Focus stays in the field when the list or its scroll bar is pressed.
          onMouseDown={(event) => event.preventDefault()}
          className="oui:absolute oui:z-[9997] oui:mt-1 oui:max-h-64 oui:w-full oui:overflow-auto oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]"
        >
          {filtered.length === 0 ? (
            <div
              role="status"
              className="oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-subtle)]"
            >
              {emptyMessage}
            </div>
          ) : (
            <div id={active.listId} role="listbox" aria-label={ariaLabel ?? t.options}>
              {filtered.map((option, index) => (
                <button
                  // Not the value, which can be an object.
                  key={active.optionId(index)}
                  id={active.optionId(index)}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  disabled={option.disabled}
                  aria-selected={isSameValue(value, option.value)}
                  className={cn(
                    'oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2.5 oui:py-2 oui:text-start oui:text-sm oui:disabled:opacity-45',
                    isSameValue(value, option.value) && 'oui:bg-[var(--color-accent)]/10',
                    index === active.index
                      ? activeOptionClass
                      : 'oui:hover:bg-[var(--color-bg-muted)]',
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => {
                    onChange(option.value);
                    close();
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
              ))}
            </div>
          )}
        </div>
      ) : null}
      {/* Last, because the text field is found as the first input. */}
      <FormValue name={name} values={[value]} disabled={disabled} />
    </div>
  );
}

const ForwardedCombobox = forwardRef(ComboboxInner);
ForwardedCombobox.displayName = 'Combobox';

/** The ref goes to the text field. */
export const Combobox = ForwardedCombobox as <T = string>(
  props: ComboboxProps<T> & InternalProps<T> & { ref?: Ref<HTMLInputElement> },
) => ReactElement;
