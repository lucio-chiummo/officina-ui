import type { Table } from '@tanstack/react-table';

import { Button } from '@officina/ui/button';
import { Checkbox } from '@officina/ui/checkbox';
import { useMessages, filtersText } from '@officina/ui/internal';
import { Popover } from '@officina/ui/popover';
import { Columns3 } from 'lucide-react';

export type ColumnsToggleProps<TData> = {
  table: Table<TData>;
  label?: string;
};

export function ColumnsToggle<TData>({ table, label: labelProp }: ColumnsToggleProps<TData>) {
  const t = useMessages('filters', filtersText);
  const label = labelProp ?? t.columns;
  const columns = table.getAllLeafColumns().filter((column) => column.getCanHide());
  return (
    <Popover
      trigger={
        <Button variant="secondary" size="sm">
          <Columns3 className="oui:size-4" />
          {label}
        </Button>
      }
    >
      <div className="oui:space-y-1">
        {columns.map((column) => (
          <label
            key={column.id}
            className="oui:flex oui:cursor-pointer oui:items-center oui:gap-2 oui:rounded-md oui:px-2 oui:py-1.5 oui:text-sm oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)]"
          >
            <Checkbox
              checked={column.getIsVisible()}
              onChange={(checked) => column.toggleVisibility(checked)}
            />
            <span className="oui:truncate">{String(column.columnDef.header ?? column.id)}</span>
          </label>
        ))}
      </div>
    </Popover>
  );
}
