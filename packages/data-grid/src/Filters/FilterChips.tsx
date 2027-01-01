import { Button } from '@officina/ui/button';
import { Chip } from '@officina/ui/chip';
import { useMessages, commonText, filtersText } from '@officina/ui/internal';

import type { FilterChip } from './useFilters';

export type FilterChipsProps = {
  /** Active filter chips to display, each removable. */
  chips: FilterChip[];
  /** Called when the user clears all chips at once. */
  onClearAll?: () => void;
  /** Label for the clear-all control. */
  clearAllLabel?: string;
};

export function FilterChips({
  chips,
  onClearAll,
  clearAllLabel: clearAllLabelProp,
}: FilterChipsProps) {
  const t = useMessages('filters', filtersText);
  const common = useMessages('common', commonText);
  const clearAllLabel = clearAllLabelProp ?? common.clearAll;
  if (!chips.length) return null;
  return (
    <div className="oui:flex oui:flex-wrap oui:items-center oui:gap-2">
      {chips.map((chip) => (
        <Chip key={chip.id} onRemove={chip.onRemove} removeLabel={t.removeFilter(chip.label)}>
          {chip.label}
        </Chip>
      ))}
      {onClearAll ? (
        <Button variant="ghost" size="xs" onClick={onClearAll}>
          {clearAllLabel}
        </Button>
      ) : null}
    </div>
  );
}
