import { cn, useMessages, filtersText } from '@officina/ui/internal';
import { SearchInput } from '@officina/ui/search-input';
import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPopover } from './FilterPopover';

export type FacetOption<T = string> = { value: T; label: string; count?: number };

export type FacetedFilterProps<T = string> = {
  /** Filter label shown on the trigger. */
  label: string;
  /** Selectable facet options, optionally with counts. */
  options: FacetOption<T>[];
  /** Currently selected option values. */
  value: T[];
  /** Called with the new selection array. */
  onChange: (value: T[]) => void;
  /** Render inline instead of inside a popover. */
  inline?: boolean;
  /** Show a search box above the options. */
  showSearch?: boolean;
  /** Placeholder for the option search box. */
  searchPlaceholder?: string;
};

export function FacetedFilter<T = string>({
  label,
  options,
  value,
  onChange,
  inline = false,
  showSearch,
  searchPlaceholder,
}: FacetedFilterProps<T>) {
  const t = useMessages('filters', filtersText);
  const [query, setQuery] = useState('');
  const filtered = useMemo(
    () => options.filter((option) => option.label.toLowerCase().includes(query.toLowerCase())),
    [options, query],
  );
  const toggle = (option: FacetOption<T>) =>
    onChange(
      value.some((item) => Object.is(item, option.value))
        ? value.filter((item) => !Object.is(item, option.value))
        : [...value, option.value],
    );
  const inlineContent = (
    <div className="oui:min-w-0 oui:space-y-2">
      {showSearch ? (
        <SearchInput value={query} onChange={setQuery} placeholder={searchPlaceholder} />
      ) : null}
      <div className="oui:flex oui:max-h-24 oui:min-w-0 oui:flex-wrap oui:gap-1.5 oui:overflow-auto oui:pe-1">
        {filtered.map((option) => {
          const active = value.some((item) => Object.is(item, option.value));
          return (
            <button
              key={String(option.value)}
              type="button"
              onClick={() => toggle(option)}
              aria-pressed={active}
              className={cn(
                'oui:inline-flex oui:max-w-full oui:items-center oui:gap-1.5 oui:rounded-full oui:border oui:px-2.5 oui:py-1 oui:text-xs oui:font-medium',
                'oui:transition-[background-color,border-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
                active
                  ? 'oui:border-[var(--color-accent)] oui:bg-[var(--color-accent-muted)] oui:text-[var(--color-accent-fg)]'
                  : 'oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-muted)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)]',
              )}
            >
              <span className="oui:truncate">{option.label}</span>
              {option.count !== undefined ? (
                <span className="oui:text-[var(--color-fg-subtle)]">{option.count}</span>
              ) : null}
            </button>
          );
        })}
        {filtered.length === 0 ? (
          <span className="oui:text-xs oui:text-[var(--color-fg-subtle)]">{t.noOptions}</span>
        ) : null}
      </div>
    </div>
  );

  const content = (
    <>
      {showSearch ? (
        <SearchInput value={query} onChange={setQuery} placeholder={searchPlaceholder} />
      ) : null}
      <div className="oui:max-h-60 oui:space-y-0.5 oui:overflow-auto">
        {filtered.map((option) => {
          const active = value.some((item) => Object.is(item, option.value));
          return (
            <button
              key={String(option.value)}
              type="button"
              onClick={() => toggle(option)}
              aria-pressed={active}
              className="oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2 oui:py-2 oui:text-start oui:text-sm oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
            >
              <span className="oui:flex oui:size-4 oui:items-center oui:justify-center oui:rounded oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]">
                {active ? <Check className="oui:size-3 oui:text-[var(--color-accent)]" /> : null}
              </span>
              <span
                className={
                  active
                    ? 'oui:flex-1 oui:text-[var(--color-fg-base)]'
                    : 'oui:flex-1 oui:text-[var(--color-fg-muted)]'
                }
              >
                {option.label}
              </span>
              {option.count !== undefined ? (
                <span className="oui:text-xs oui:text-[var(--color-fg-subtle)]">
                  {option.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </>
  );

  if (inline) return inlineContent;

  return (
    <FilterPopover label={label} activeCount={value.length}>
      {content}
    </FilterPopover>
  );
}
