import { Button } from '@officina/ui/button';
import { Chip } from '@officina/ui/chip';

import type { FilterChip } from './useFilters';

export type FilterChipsProps = {
  /** Active filter chips to display, each removable. */
  chips: FilterChip[];
  /** Called when the user clears all chips at once. */
  onClearAll?: () => void;
  /** Label for the clear-all control. */
  clearAllLabel?: string;
};

export function FilterChips({ chips, onClearAll, clearAllLabel = 'Clear all' }: FilterChipsProps) {
  if (!chips.length) return null;
  return (
    <div className="oui:flex oui:flex-wrap oui:items-center oui:gap-2">
      {chips.map((chip) => (
        <Chip key={chip.id} onRemove={chip.onRemove} removeLabel={`Remove filter: ${chip.label}`}>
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
