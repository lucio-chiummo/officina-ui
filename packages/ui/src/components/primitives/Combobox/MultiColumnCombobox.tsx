import { activeOptionClass } from '@lib/activeOption';
import { FormValue } from '@lib/FormValue';
import { useMessages } from '@lib/i18n/context';
import { comboboxText, commonText } from '@lib/i18n/messages';
import { isComposing, keepKey } from '@lib/keyboard';
import { useActiveOption } from '@lib/useActiveOption';
import { cn } from '@lib/utils/cn';
import { ChevronDown, X } from 'lucide-react';
import { matchSorter } from 'match-sorter';
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useId,
  type FocusEventHandler,
} from 'react';

export type MultiColumnComboboxColumn = {
  key: string;
  header: string;
  width?: string;
};

export type MultiColumnComboboxItem = Record<string, string> & { id: string };

export type MultiColumnComboboxProps = {
  /** Selectable rows, each carrying a value per column. */
  items: MultiColumnComboboxItem[];
  /** Column definitions shown in the dropdown grid. */
  columns: MultiColumnComboboxColumn[];
  /** Id of the selected item, or null. */
  value: string | null;
  /** Called with the new selection id (or null when cleared). */
  onChange: (id: string | null) => void;
  /** Column key shown in the input when an item is selected. Defaults to first column. */
  displayKey?: string;
  /** Visible field label. */
  label?: string;
  /** Placeholder when nothing is selected. */
  placeholder?: string;
  /** Message shown when no items match the query. */
  emptyMessage?: string;
  /** Disable the control. */
  disabled?: boolean;
  /** Show a clear button when a value is selected. */
  clearable?: boolean;
  /** Form field name. The form sends the id of the selected item. */
  name?: string;
  /** Explicit id for the input. */
  id?: string;
  /** Marks the field as required for native form validation and `aria-required`. */
  required?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  /** Accessible name, when no label is visible. */
  'aria-label'?: string;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  className?: string;
};

/**
 * Combobox whose popup is a small table — search across all columns, render
 * structured rows. For picking entities with several identifying fields
 * (e.g. SKU + name + stock, employee + department + role).
 * The ref goes to the text field.
 */
export const MultiColumnCombobox = forwardRef<HTMLInputElement, MultiColumnComboboxProps>(
  function MultiColumnCombobox(
    {
      items,
      columns,
      value,
      onChange,
      displayKey,
      label,
      placeholder: placeholderProp,
      emptyMessage: emptyMessageProp,
      disabled = false,
      clearable = true,
      name,
      id: idProp,
      required,
      'aria-required': ariaRequired,
      'aria-invalid': ariaInvalid,
      invalid = ariaInvalid,
      'aria-describedby': ariaDescribedBy,
      'aria-label': ariaLabel,
      onBlur,
      onFocus,
      className,
    },
    ref,
  ) {
    const t = useMessages('common', commonText);
    const combobox = useMessages('combobox', comboboxText);
    const placeholder = placeholderProp ?? t.searchPlaceholder;
    const emptyMessage = emptyMessageProp ?? t.noResults;
    const generatedId = useId();
    const id = idProp ?? generatedId;
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const rootRef = useRef<HTMLDivElement>(null);
    const display = displayKey ?? columns[0]?.key ?? 'id';

    const selected = items.find((item) => item.id === value) ?? null;
    const searchKeys = useMemo(() => columns.map((c) => c.key), [columns]);
    const filtered = useMemo(
      () => (query ? matchSorter(items, query, { keys: searchKeys }) : items),
      [items, query, searchKeys],
    );

    const active = useActiveOption(filtered, open, id);
    const { setIndex: setActiveIndex } = active;
    const close = useCallback(() => {
      setOpen(false);
      setActiveIndex(-1);
      setQuery('');
    }, [setActiveIndex]);

    useEffect(() => {
      const onPointerDown = (event: MouseEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) close();
      };
      document.addEventListener('mousedown', onPointerDown);
      return () => {
        document.removeEventListener('mousedown', onPointerDown);
      };
    }, [close]);

    const commit = (item: MultiColumnComboboxItem) => {
      onChange(item.id);
      close();
    };

    const inputValue = open ? query : (selected?.[display] ?? '');

    return (
      <div
        ref={rootRef}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close();
        }}
        className={cn('oui:relative oui:flex oui:flex-col oui:gap-1.5', className)}
      >
        {label ? (
          <label
            htmlFor={id}
            className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]"
          >
            {label}
          </label>
        ) : null}
        <div className="oui:relative">
          <input
            ref={ref}
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-haspopup="grid"
            aria-controls={active.controls}
            aria-activedescendant={active.activeId}
            aria-autocomplete="list"
            value={inputValue}
            placeholder={selected ? (selected[display] ?? placeholder) : placeholder}
            disabled={disabled}
            // The text is empty while the list is open, also when an item is chosen.
            required={required && !selected}
            aria-required={(required ?? ariaRequired) ? true : undefined}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={ariaDescribedBy}
            aria-label={ariaLabel}
            onBlur={onBlur}
            onFocus={(event) => {
              setOpen(true);
              onFocus?.(event);
            }}
            // A click opens it again after an item was picked, when focus is there already.
            onClick={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (isComposing(event)) return;
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setOpen(true);
                active.move(1);
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setOpen(true);
                active.move(-1);
              } else if (event.key === 'Enter' && active.isUsable) {
                event.preventDefault();
                const item = filtered[active.index];
                if (item) commit(item);
              } else if (event.key === 'Escape' && open) {
                keepKey(event);
                close();
              }
            }}
            className="oui:block oui:h-9 oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:pe-14 oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:placeholder:text-[var(--color-fg-subtle)] oui:focus:outline-none oui:focus-visible:border-[var(--color-accent)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/20 oui:disabled:cursor-not-allowed oui:disabled:opacity-50 oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus-visible:ring-[var(--color-danger)]"
          />
          <div className="oui:absolute oui:inset-y-0 oui:end-2 oui:flex oui:items-center oui:gap-0.5">
            {clearable && selected && !disabled ? (
              <button
                type="button"
                aria-label={combobox.clearSelection}
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  // The button goes away: with the keyboard, focus would be lost.
                  if (document.activeElement === event.currentTarget) {
                    rootRef.current?.querySelector('input')?.focus();
                  }
                  onChange(null);
                  setQuery('');
                }}
                className="oui:rounded oui:p-0.5 oui:text-[var(--color-fg-subtle)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
              >
                <X className="oui:size-3.5" />
              </button>
            ) : null}
            <ChevronDown
              className={cn(
                'oui:size-4 oui:text-[var(--color-fg-subtle)]',
                disabled && 'oui:opacity-50',
              )}
              aria-hidden="true"
            />
          </div>
        </div>

        {open ? (
          <div
            role="presentation"
            // Focus stays in the field when the list or its scroll bar is pressed.
            onMouseDown={(event) => event.preventDefault()}
            className="oui:absolute oui:start-0 oui:end-0 oui:top-full oui:z-30 oui:mt-1 oui:max-h-72 oui:overflow-auto oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-md)]"
          >
            <table
              id={active.listId}
              role="grid"
              aria-label={label ?? ariaLabel ?? t.options}
              className="oui:w-full oui:border-collapse oui:text-sm"
            >
              <thead className="oui:sticky oui:top-0 oui:bg-[var(--color-bg-subtle)]">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      style={column.width ? { width: column.width } : undefined}
                      className="oui:border-b oui:border-[var(--color-border)] oui:px-3 oui:py-1.5 oui:text-start oui:text-[0.6875rem] oui:font-semibold oui:tracking-wide oui:text-[var(--color-fg-muted)] oui:uppercase"
                    >
                      {column.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="oui:px-3 oui:py-4 oui:text-center oui:text-[var(--color-fg-subtle)]"
                    >
                      {emptyMessage}
                    </td>
                  </tr>
                ) : (
                  filtered.map((item, index) => (
                    <tr
                      key={item.id}
                      id={active.optionId(index)}
                      aria-selected={item.id === value}
                      onClick={() => {
                        commit(item);
                      }}
                      onMouseEnter={() => {
                        setActiveIndex(index);
                      }}
                      className={cn(
                        'oui:cursor-pointer oui:transition-colors oui:duration-[var(--motion-fast)]',
                        index === active.index && activeOptionClass,
                        item.id === value && 'oui:bg-[var(--color-accent)]/8',
                      )}
                    >
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className="oui:border-b oui:border-[var(--color-border-subtle)] oui:px-3 oui:py-2 oui:text-[var(--color-fg-base)]"
                        >
                          {item[column.key]}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
        {/* Last, because the text field is found as the first input. */}
        <FormValue name={name} values={[value]} disabled={disabled} />
      </div>
    );
  },
);
