import { useMessages } from '@lib/i18n/context';
import { transferListText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Button } from '@primitives/Button';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';

export interface TransferListItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface TransferListProps {
  /** All transferable items across both panes. */
  items: TransferListItem[];
  /** Ids of items currently in the selected pane (controlled). */
  value: string[];
  /** Called with the next array of selected ids when items move. */
  onChange: (value: string[]) => void;
  /** Heading for the available (left) pane. */
  availableLabel?: string;
  /** Heading for the selected (right) pane. */
  selectedLabel?: string;
  /** Extra classes for the component wrapper. */
  className?: string;
}

export function TransferList({
  items,
  value,
  onChange,
  availableLabel: availableLabelProp,
  selectedLabel: selectedLabelProp,
  className,
}: TransferListProps) {
  const t = useMessages('transferList', transferListText);
  const availableLabel = availableLabelProp ?? t.available;
  const selectedLabel = selectedLabelProp ?? t.selected;
  const [pickedAvailable, setPickedAvailable] = useState<string[]>([]);
  const [pickedSelected, setPickedSelected] = useState<string[]>([]);
  const selectedSet = useMemo(() => new Set(value), [value]);
  const available = items.filter((item) => !selectedSet.has(item.value));
  const selected = items.filter((item) => selectedSet.has(item.value));

  return (
    <div
      className={cn(
        'oui:grid oui:grid-cols-1 oui:gap-3 oui:md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]',
        className,
      )}
    >
      <TransferColumn
        label={availableLabel}
        items={available}
        picked={pickedAvailable}
        onPicked={setPickedAvailable}
      />
      <div className="oui:flex oui:items-center oui:justify-center oui:gap-2 oui:md:flex-col">
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={t.moveRight}
          onClick={() => {
            // The app can have moved some of them itself since they were picked.
            const moved = pickedAvailable.filter((id) =>
              available.some((item) => item.value === id),
            );
            if (moved.length > 0) onChange([...value, ...moved]);
            setPickedAvailable([]);
          }}
        >
          <ArrowRight className="oui:size-4 oui:rtl:-scale-x-100" />
        </Button>
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={t.moveLeft}
          onClick={() => {
            const kept = value.filter((item) => !pickedSelected.includes(item));
            if (kept.length < value.length) onChange(kept);
            setPickedSelected([]);
          }}
        >
          <ArrowLeft className="oui:size-4 oui:rtl:-scale-x-100" />
        </Button>
      </div>
      <TransferColumn
        label={selectedLabel}
        items={selected}
        picked={pickedSelected}
        onPicked={setPickedSelected}
      />
    </div>
  );
}

function TransferColumn({
  label,
  items,
  picked,
  onPicked,
}: {
  label: string;
  items: TransferListItem[];
  picked: string[];
  onPicked: (value: string[]) => void;
}) {
  return (
    <div className="oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]">
      <div className="oui:border-b oui:border-[var(--color-border)] oui:px-3 oui:py-2 oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
        {label}
      </div>
      <div
        className="oui:max-h-72 oui:overflow-auto oui:p-2 oui:print:max-h-none oui:print:overflow-visible"
        role="group"
        aria-label={label}
      >
        {items.map((item) => (
          <label
            key={item.value}
            className="oui:flex oui:cursor-pointer oui:items-center oui:gap-2 oui:rounded oui:px-2 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-muted)] oui:has-disabled:cursor-not-allowed oui:has-disabled:opacity-50"
          >
            <input
              type="checkbox"
              className="oui:shrink-0"
              disabled={item.disabled}
              checked={picked.includes(item.value)}
              onChange={(event) =>
                onPicked(
                  event.target.checked
                    ? [...picked, item.value]
                    : picked.filter((value) => value !== item.value),
                )
              }
            />
            <span className="oui:min-w-0">{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
