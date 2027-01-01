import { Badge } from '@officina/ui/badge';
import { Button } from '@officina/ui/button';
import { cn, useMessages, filtersText } from '@officina/ui/internal';
import { Popover } from '@officina/ui/popover';
import { Filter, Plus, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';

import { isGroup, type FilterCondition } from '../filters-core';
import { FilterBuilder } from './FilterBuilder';
import { FilterChips } from './FilterChips';
import { useFiltersContext } from './FiltersContext';

const LazyFilterGroupEditor = lazy(() =>
  import('./FilterGroupEditor').then((module) => ({ default: module.FilterGroupEditor })),
);

export type FilterBarProps = {
  /** Extra classes for the filter bar container. */
  className?: string;
  /** Saved-views control rendered in the bar. */
  savedViews?: ReactNode;
  /** Label for the add-filter control. */
  addLabel?: string;
  /** Label for the clear-filters control. */
  clearLabel?: string;
};

export function FilterBar({
  className,
  savedViews,
  addLabel: addLabelProp,
  clearLabel,
}: FilterBarProps) {
  const t = useMessages('filters', filtersText);
  const addLabel = addLabelProp ?? t.addFilter;
  const filters = useFiltersContext();
  const addButtonId = useId();
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const hasGroups = useMemo(
    () => filters.state.root.conditions.some((node) => isGroup(node)),
    [filters.state.root.conditions],
  );
  const [advanced, setAdvanced] = useState(hasGroups);

  useEffect(() => {
    if (hasGroups) setAdvanced(true);
  }, [hasGroups]);

  const focusAddButton = () => {
    const focus = () => {
      const button = addButtonRef.current ?? document.getElementById(addButtonId);
      button?.focus();
    };
    if (typeof window !== 'undefined' && 'requestAnimationFrame' in window) {
      window.requestAnimationFrame(focus);
      return;
    }
    focus();
  };

  const chips = filters.chips.map((chip) => ({
    ...chip,
    onRemove: () => {
      chip.onRemove();
      focusAddButton();
    },
  }));

  const rootConditions = filters.state.root.conditions.filter(
    (node): node is FilterCondition => !isGroup(node),
  );

  return (
    <div className={cn('oui:flex oui:flex-wrap oui:items-center oui:gap-2', className)}>
      <Popover
        trigger={
          <Button id={addButtonId} ref={addButtonRef} variant="secondary" size="sm">
            <Plus className="oui:size-4" />
            {addLabel}
            {filters.activeCount > 0 ? <Badge tone="info">{filters.activeCount}</Badge> : null}
          </Button>
        }
        className="oui:w-[min(48rem,calc(100vw-1rem))] oui:max-w-[calc(100vw-1rem)]"
      >
        <div className="oui:space-y-4">
          <div className="oui:flex oui:flex-wrap oui:items-center oui:justify-between oui:gap-2">
            <div className="oui:flex oui:flex-wrap oui:items-center oui:gap-2">
              <span className="oui:inline-flex oui:size-8 oui:items-center oui:justify-center oui:rounded-md oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-muted)]">
                <Filter className="oui:size-4" />
              </span>
              <div>
                <p className="oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]">
                  {t.filters}
                </p>
                <p className="oui:text-xs oui:text-[var(--color-fg-subtle)]">
                  {filters.mode === 'server' ? t.serverMode : t.clientMode}
                </p>
              </div>
            </div>
            <Button
              variant={advanced ? 'soft' : 'ghost'}
              size="xs"
              onClick={() => setAdvanced((next) => !next)}
            >
              <SlidersHorizontal className="oui:size-3.5" />
              {t.advanced}
            </Button>
          </div>

          <div className="oui:flex oui:flex-wrap oui:gap-1.5" aria-label={t.addFilterField}>
            {filters.fields.length > 0 ? (
              filters.fields.map((field) => (
                <Button
                  key={field.id}
                  variant="ghost"
                  size="xs"
                  onClick={() => filters.addCondition(field.id)}
                >
                  {field.label}
                </Button>
              ))
            ) : (
              <p className="oui:text-sm oui:text-[var(--color-fg-subtle)]">{t.noFields}</p>
            )}
          </div>

          {advanced ? (
            <Suspense
              fallback={
                <div
                  aria-busy="true"
                  className="oui:h-28 oui:rounded-md oui:border oui:border-dashed oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)]"
                />
              }
            >
              <LazyFilterGroupEditor />
            </Suspense>
          ) : rootConditions.length > 0 ? (
            <div className="oui:space-y-2">
              {rootConditions.map((condition) => (
                <FilterBuilder
                  key={condition.id}
                  condition={condition}
                  fields={filters.fields}
                  onChange={filters.updateCondition}
                  onRemove={filters.removeCondition}
                />
              ))}
            </div>
          ) : (
            <p className="oui:rounded-md oui:border oui:border-dashed oui:border-[var(--color-border)] oui:px-3 oui:py-4 oui:text-sm oui:text-[var(--color-fg-subtle)]">
              {t.chooseField}
            </p>
          )}
        </div>
      </Popover>

      <FilterChips
        chips={chips}
        {...(filters.activeCount > 0
          ? {
              onClearAll: () => {
                filters.clear();
                focusAddButton();
              },
            }
          : {})}
        {...(clearLabel ? { clearAllLabel: clearLabel } : {})}
      />

      {savedViews}
    </div>
  );
}
