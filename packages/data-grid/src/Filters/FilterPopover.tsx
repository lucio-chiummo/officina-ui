import type { ReactNode } from 'react';

import { Badge } from '@officina/ui/badge';
import { Button } from '@officina/ui/button';
import { LocalText, useMessages, commonText, filtersText } from '@officina/ui/internal';
import { Popover } from '@officina/ui/popover';
import { Filter } from 'lucide-react';

export type FilterPopoverProps = {
  /** Trigger button label. */
  label: string;
  /** Number of active filters; shown as a badge on the trigger. */
  activeCount?: number;
  /** Called when the apply button is pressed. */
  onApply?: () => void;
  /** Called when the clear button is pressed. */
  onClear?: () => void;
  /** Filter controls rendered inside the popover. */
  children: ReactNode;
  /** Leading icon on the trigger. */
  icon?: ReactNode;
  /** Label for the apply button. */
  applyLabel?: string;
  /** Label for the clear button. */
  clearLabel?: string;
};

export function FilterPopover({
  label,
  activeCount = 0,
  onApply,
  onClear,
  children,
  icon,
  applyLabel: applyLabelProp,
  clearLabel: clearLabelProp,
}: FilterPopoverProps) {
  const t = useMessages('filters', filtersText);
  const common = useMessages('common', commonText);
  const applyLabel = applyLabelProp ?? t.apply;
  const clearLabel = clearLabelProp ?? common.clear;
  return (
    <Popover
      trigger={
        <Button variant="secondary" size="sm" className="oui:max-w-60 oui:justify-start">
          {icon ?? <Filter className="oui:size-4" />}
          <LocalText className="oui:truncate">{label}</LocalText>
          {activeCount > 0 ? <Badge tone="info">{activeCount}</Badge> : null}
        </Button>
      }
      className="oui:w-[min(28rem,94vw)] oui:max-w-[94vw]"
    >
      {({ close }) => (
        <div className="oui:space-y-3">
          {children}
          {onApply || onClear ? (
            <div className="oui:flex oui:justify-end oui:gap-2 oui:border-t oui:border-[var(--color-border-subtle)] oui:pt-3">
              {onClear ? (
                <Button variant="ghost" size="sm" onClick={onClear}>
                  {clearLabel}
                </Button>
              ) : null}
              {onApply ? (
                <Button
                  size="sm"
                  onClick={() => {
                    onApply();
                    close();
                  }}
                >
                  {applyLabel}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </Popover>
  );
}
