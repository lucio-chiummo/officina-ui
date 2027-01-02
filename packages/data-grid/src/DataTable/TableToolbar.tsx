import type { ReactNode } from 'react';

import { commonText, useMessages } from '@officina/ui/internal';
import { SearchInput } from '@officina/ui/search-input';

export type TableToolbarProps = {
  /**
   * Built-in search box config; omit to hide the search input. Its accessible name is `aria-label`,
   * or else the placeholder, or else "Search".
   */
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    'aria-label'?: string;
  };
  /** Filter controls rendered in the toolbar's filter slot. */
  filters?: ReactNode;
  /** Bulk-action controls shown when rows are selected. */
  bulkActions?: ReactNode;
  /** Column visibility toggle control. */
  columnsToggle?: ReactNode;
  /** Arbitrary content pinned to the right edge of the toolbar. */
  rightSlot?: ReactNode;
};

export function TableToolbar({
  search,
  filters,
  bulkActions,
  columnsToggle,
  rightSlot,
}: TableToolbarProps) {
  const t = useMessages('common', commonText);
  return (
    <div className="oui:flex oui:flex-col oui:gap-3 oui:border-b oui:border-[var(--color-border-subtle)] oui:pb-3 oui:sm:flex-row oui:sm:items-center oui:sm:justify-between">
      <div className="oui:flex oui:min-w-0 oui:flex-1 oui:flex-wrap oui:items-center oui:gap-2">
        {search ? (
          <SearchInput
            className="oui:w-full oui:sm:w-72"
            value={search.value}
            onChange={search.onChange}
            placeholder={search.placeholder}
            aria-label={search['aria-label'] || search.placeholder || t.search}
          />
        ) : null}
        {filters}
      </div>
      <div className="oui:flex oui:shrink-0 oui:flex-wrap oui:items-center oui:gap-2">
        {bulkActions}
        {columnsToggle}
        {rightSlot}
      </div>
    </div>
  );
}
