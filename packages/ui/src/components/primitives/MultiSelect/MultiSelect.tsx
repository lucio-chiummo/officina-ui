import { useMessages } from '@lib/i18n/context';
import { commonText, multiSelectText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Check, ChevronDown } from 'lucide-react';
import { matchSorter } from 'match-sorter';
import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEventHandler,
  type ReactElement,
  type Ref,
} from 'react';

import type { ComboboxOption } from '../Combobox';

import { Chip } from '../Chip';

export type MultiSelectProps<T = string> = {
  /** Selectable options. */
  options: ComboboxOption<T>[];
  /** Currently selected values. */
  value: T[];
  /** Called with the updated selection. */
  onChange: (value: T[]) => void;
  placeholder?: string;
  /** Message shown when no options match. */
  emptyMessage?: string;
  /** Max chips to render before collapsing into a "+N" badge. */
  maxBadgeCount?: number;
  chipsClassName?: string;
  /** Show a "select all" control. */
  showSelectAll?: boolean;
  /** Label for the select-all control. */
  selectAllLabel?: string;
  /** Label for the clear-all control. */
  clearAllLabel?: string;
  /** Control size. */
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
  /** Element id, applied to the trigger button. */
  id?: string;
  /** Form field name, for native form submission / form libraries. */
  name?: string;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

function MultiSelectInner<T = string>(
  {
    options,
    value,
    onChange,
    placeholder,
    emptyMessage: emptyMessageProp,
    maxBadgeCount = 3,
    chipsClassName,
    showSelectAll,
    selectAllLabel: selectAllLabelProp,
    clearAllLabel: clearAllLabelProp,
    size = 'md',
    disabled,
    className,
    id,
    name,
    invalid,
    'aria-describedby': ariaDescribedBy,
    onBlur,
    onFocus,
  }: MultiSelectProps<T>,
  ref: Ref<HTMLButtonElement>,
) {
  const t = useMessages('common', commonText);
  const multi = useMessages('multiSelect', multiSelectText);
  const emptyMessage = emptyMessageProp ?? t.noResults;
  const selectAllLabel = selectAllLabelProp ?? multi.selectAll;
  const clearAllLabel = clearAllLabelProp ?? t.clearAll;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const filtered = useMemo(
    () => (query ? matchSorter(options, query, { keys: ['label'] }) : options),
    [options, query],
  );
  const selected = options.filter((option) => value.some((item) => Object.is(item, option.value)));
  const visible = selected.slice(0, maxBadgeCount);
  const setValue = (option: ComboboxOption<T>) => {
    const exists = value.some((item) => Object.is(item, option.value));
    onChange(
      exists ? value.filter((item) => !Object.is(item, option.value)) : [...value, option.value],
    );
  };
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  return (
    <div ref={rootRef} className={cn('oui:relative', className)}>
      <button
        ref={ref}
        id={id}
        name={name}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-describedby={ariaDescribedBy}
        onBlur={onBlur}
        onFocus={onFocus}
        onClick={() => setOpen((next) => !next)}
        onKeyDown={(event) => {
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
          if (event.key === 'Enter' && open && filtered[activeIndex]) {
            event.preventDefault();
            setValue(filtered[activeIndex]);
          }
          if (event.key === 'Escape') {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
        className={cn(
          'oui:flex oui:min-h-9 oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-2 oui:text-start',
          'oui:transition-[border-color,box-shadow,background-color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
          'oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:focus:outline-none oui:disabled:opacity-50',
          invalid && 'oui:border-[var(--color-danger)]',
          size === 'sm' && 'oui:min-h-8 oui:text-xs',
        )}
      >
        <span
          className={cn(
            'oui:flex oui:min-w-0 oui:flex-1 oui:flex-wrap oui:gap-1 oui:py-1',
            chipsClassName,
          )}
        >
          {selected.length === 0 ? (
            <span className="oui:text-sm oui:text-[var(--color-fg-subtle)]">{placeholder}</span>
          ) : null}
          {visible.map((option) => (
            <Chip key={String(option.value)} size="sm">
              {option.label}
            </Chip>
          ))}
          {selected.length > maxBadgeCount ? (
            <Chip size="sm">+{selected.length - maxBadgeCount}</Chip>
          ) : null}
        </span>
        <ChevronDown className="oui:size-4 oui:text-[var(--color-fg-subtle)]" />
      </button>
      {open ? (
        <div className="oui:absolute oui:z-[9997] oui:mt-1 oui:w-full oui:overflow-hidden oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-emphasized)]">
          <input
            value={query}
            placeholder={placeholder}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Backspace' && !query && value.length) onChange(value.slice(0, -1));
              if (event.key === 'Escape') {
                setOpen(false);
                setActiveIndex(-1);
              }
            }}
            className="oui:m-2 oui:mb-1 oui:h-9 oui:w-[calc(100%-1rem)] oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:text-sm oui:outline-none oui:focus:border-[var(--color-accent)] oui:focus:ring-2 oui:focus:ring-[var(--color-accent)]/20"
          />
          {showSelectAll ? (
            <button
              type="button"
              onClick={() =>
                onChange(
                  value.length === options.length ? [] : options.map((option) => option.value),
                )
              }
              className="oui:mx-2 oui:mb-1 oui:w-[calc(100%-1rem)] oui:rounded-md oui:bg-[var(--color-bg-muted)] oui:px-3 oui:py-1.5 oui:text-start oui:text-xs oui:font-medium oui:text-[var(--color-fg-base)] oui:hover:brightness-110"
            >
              {value.length === options.length ? clearAllLabel : selectAllLabel}
            </button>
          ) : null}
          <div
            role="listbox"
            aria-multiselectable="true"
            className="oui:max-h-60 oui:overflow-auto oui:px-1 oui:pb-1"
          >
            {filtered.length === 0 ? (
              <div className="oui:px-2 oui:py-2 oui:text-sm oui:text-[var(--color-fg-subtle)]">
                {emptyMessage}
              </div>
            ) : null}
            {filtered.map((option, index) => {
              const active = value.some((item) => Object.is(item, option.value));
              return (
                <button
                  key={String(option.value)}
                  type="button"
                  role="option"
                  aria-selected={active}
                  disabled={option.disabled}
                  onClick={() => setValue(option)}
                  className={cn(
                    'oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2 oui:py-2 oui:text-start oui:text-sm oui:hover:bg-[var(--color-bg-muted)] oui:disabled:opacity-45',
                    active && 'oui:bg-[var(--color-accent)]/10',
                    index === activeIndex && 'oui:bg-[var(--color-bg-muted)]',
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className="oui:flex-1 oui:truncate">{option.label}</span>
                  {active ? <Check className="oui:size-4 oui:text-[var(--color-accent)]" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

const ForwardedMultiSelect = forwardRef(MultiSelectInner);
ForwardedMultiSelect.displayName = 'MultiSelect';

export const MultiSelect = ForwardedMultiSelect as <T = string>(
  props: MultiSelectProps<T> & { ref?: Ref<HTMLButtonElement> },
) => ReactElement;
