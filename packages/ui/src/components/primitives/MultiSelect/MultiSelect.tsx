import { activeOptionClass } from '@lib/activeOption';
import { useFieldLabel } from '@lib/fieldLabel';
import { FormValue } from '@lib/FormValue';
import { useMessages } from '@lib/i18n/context';
import { commonText, multiSelectText } from '@lib/i18n/messages';
import { isComposing, keepKey } from '@lib/keyboard';
import { useActiveOption } from '@lib/useActiveOption';
import { cn } from '@lib/utils/cn';
import { Check, ChevronDown } from 'lucide-react';
import { matchSorter } from 'match-sorter';
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type FocusEventHandler,
  type KeyboardEvent,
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
  /** Form field name. The form sends one entry for each selected value. */
  name?: string;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

function MultiSelectInner<T = string>(
  {
    options,
    value: valueProp,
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
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    'aria-labelledby': labelledBy,
    onBlur,
    onFocus,
  }: MultiSelectProps<T>,
  ref: Ref<HTMLButtonElement>,
) {
  // Form libraries give nothing for a field without a default value.
  const value = (valueProp as T[] | null | undefined) ?? [];
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const t = useMessages('common', commonText);
  const multi = useMessages('multiSelect', multiSelectText);
  const emptyMessage = emptyMessageProp ?? t.noResults;
  const selectAllLabel = selectAllLabelProp ?? multi.selectAll;
  const clearAllLabel = clearAllLabelProp ?? t.clearAll;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const valueId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const filtered = useMemo(
    () => (query ? matchSorter(options, query, { keys: ['label'] }) : options),
    [options, query],
  );
  const selected = options.filter((option) => value.some((item) => Object.is(item, option.value)));
  const visible = selected.slice(0, maxBadgeCount);
  // "Select all" leaves disabled options as they are, and values that are not in the list.
  const enabled = options.filter((option) => !option.disabled).map((option) => option.value);
  const areAllSelected = enabled.every((item) => value.includes(item));
  const active = useActiveOption(filtered, open, id);
  const { setIndex: setActiveIndex } = active;
  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
    setQuery('');
  }, [setActiveIndex]);
  const focus = (element: 'button' | 'input') =>
    rootRef.current?.querySelector<HTMLElement>(element)?.focus();
  const setValue = (option: ComboboxOption<T>) => {
    const exists = value.some((item) => Object.is(item, option.value));
    onChange(
      exists ? value.filter((item) => !Object.is(item, option.value)) : [...value, option.value],
    );
  };
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [close]);
  // The search field takes focus when the list opens, except on touch screens, where the
  // keyboard would cover the list.
  const focusSearch = useRef(true);
  useEffect(() => {
    if (open && focusSearch.current) rootRef.current?.querySelector('input')?.focus();
    focusSearch.current = true;
  }, [open]);

  /** Of the button and the search field. */
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (isComposing(event)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      active.move(event.key === 'ArrowDown' ? 1 : -1);
    }
    const option = filtered[active.index];
    if (event.key === 'Enter' && active.isUsable && option) {
      event.preventDefault();
      setValue(option);
    }
    if (event.key === 'Escape' && open) {
      keepKey(event);
      focus('button');
      close();
    }
  };

  return (
    <div
      ref={rootRef}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        close();
        // Moving into the list is not leaving the field.
        onBlur?.(event as unknown as FocusEvent<HTMLButtonElement>);
      }}
      className={cn('oui:relative', className)}
    >
      <button
        ref={ref}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        // The label alone would hide the selected options from screen readers.
        aria-labelledby={ariaLabelledBy ? `${ariaLabelledBy} ${valueId}` : undefined}
        aria-describedby={ariaDescribedBy}
        onFocus={onFocus}
        // Safari gives buttons no focus on click, so it is set below.
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          focusSearch.current = (event.nativeEvent as PointerEvent).pointerType !== 'touch';
          if (open || !focusSearch.current) focus('button');
          if (open) close();
          else setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={cn(
          'oui:flex oui:min-h-9 oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-2 oui:text-start',
          'oui:transition-[border-color,box-shadow,background-color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
          'oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:focus:outline-none oui:disabled:opacity-50',
          invalid &&
            'oui:border-[var(--color-danger)] oui:focus:border-[var(--color-danger)] oui:focus:ring-2 oui:focus:ring-[var(--color-danger)]',
          size === 'sm' && 'oui:min-h-8 oui:text-xs',
        )}
      >
        <span
          id={valueId}
          className={cn(
            'oui:flex oui:min-w-0 oui:flex-1 oui:flex-wrap oui:gap-1 oui:py-1',
            chipsClassName,
          )}
        >
          {selected.length === 0 ? (
            <span className="oui:min-w-0 oui:text-sm oui:text-[var(--color-fg-subtle)]">
              {placeholder}
            </span>
          ) : null}
          {visible.map((option) => (
            <Chip key={options.indexOf(option)} size="sm">
              {option.label}
            </Chip>
          ))}
          {selected.length > maxBadgeCount ? (
            <Chip size="sm">+{selected.length - maxBadgeCount}</Chip>
          ) : null}
        </span>
        <ChevronDown className="oui:size-4 oui:shrink-0 oui:text-[var(--color-fg-subtle)]" />
      </button>
      {open ? (
        <div
          role="presentation"
          // Focus stays in the field when the list or its scroll bar is pressed.
          onMouseDown={(event) => {
            if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
          }}
          className="oui:absolute oui:z-[9997] oui:mt-1 oui:w-full oui:overflow-hidden oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-emphasized)]"
        >
          <input
            value={query}
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-label={placeholder ?? t.search}
            aria-controls={active.controls}
            aria-activedescendant={active.activeId}
            placeholder={placeholder}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(event.target.value ? 0 : -1);
            }}
            onKeyDown={(event) => {
              // Enter picks an option, if there is one; it must not send the form around the field.
              if (event.key === 'Enter') event.preventDefault();
              if (event.key === 'Backspace' && !query && value.length) onChange(value.slice(0, -1));
              onKeyDown(event);
            }}
            className="oui:m-2 oui:mb-1 oui:h-9 oui:w-[calc(100%-1rem)] oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:text-sm oui:outline-none oui:focus:border-[var(--color-accent)] oui:focus:ring-2 oui:focus:ring-[var(--color-accent)]/20"
          />
          {showSelectAll ? (
            <button
              type="button"
              onClick={() =>
                onChange(
                  areAllSelected
                    ? value.filter((item) => !enabled.includes(item))
                    : [...value, ...enabled.filter((item) => !value.includes(item))],
                )
              }
              className="oui:mx-2 oui:mb-1 oui:w-[calc(100%-1rem)] oui:rounded-md oui:bg-[var(--color-bg-muted)] oui:px-3 oui:py-1.5 oui:text-start oui:text-xs oui:font-medium oui:text-[var(--color-fg-base)] oui:hover:brightness-110"
            >
              {areAllSelected ? clearAllLabel : selectAllLabel}
            </button>
          ) : null}
          {filtered.length === 0 ? (
            <div
              role="status"
              className="oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-subtle)]"
            >
              {emptyMessage}
            </div>
          ) : null}
          <div
            id={active.listId}
            role="listbox"
            hidden={filtered.length === 0}
            aria-label={placeholder ?? t.options}
            aria-multiselectable="true"
            className="oui:max-h-60 oui:overflow-auto oui:px-1 oui:pb-1"
          >
            {filtered.map((option, index) => {
              const isSelected = value.some((item) => Object.is(item, option.value));
              return (
                <button
                  // Not the value, which can be an object.
                  key={active.optionId(index)}
                  type="button"
                  id={active.optionId(index)}
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  disabled={option.disabled}
                  onClick={() => setValue(option)}
                  className={cn(
                    'oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2 oui:py-2 oui:text-start oui:text-sm oui:hover:bg-[var(--color-bg-muted)] oui:disabled:opacity-45',
                    isSelected && 'oui:bg-[var(--color-accent)]/10',
                    index === active.index && activeOptionClass,
                  )}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className="oui:flex-1 oui:truncate">{option.label}</span>
                  {isSelected ? (
                    <Check className="oui:size-4 oui:text-[var(--color-accent)]" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {/* Last, because the search field is found as the first input. */}
      <FormValue name={name} values={value} disabled={disabled} />
    </div>
  );
}

const ForwardedMultiSelect = forwardRef(MultiSelectInner);
ForwardedMultiSelect.displayName = 'MultiSelect';

export const MultiSelect = ForwardedMultiSelect as <T = string>(
  props: MultiSelectProps<T> & { ref?: Ref<HTMLButtonElement> },
) => ReactElement;
