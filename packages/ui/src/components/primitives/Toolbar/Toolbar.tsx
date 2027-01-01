import type { ReactNode } from 'react';

import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { onToolbarKeyDown } from '@lib/keyboard';
import { MoreHorizontal } from 'lucide-react';

import { Button } from '../Button';
import { Dropdown, type DropdownSection } from '../Dropdown';
import { Separator } from '../Separator';

export type ToolbarProps = {
  /** Control groups; each inner array renders as a divided cluster. */
  groups: ReactNode[][];
  /** Actions collapsed into an overflow menu. */
  overflow?: DropdownSection[];
  /** Name of the toolbar for screen readers, such as "Text formatting". */
  'aria-label'?: string;
};

export function Toolbar({ groups, overflow, 'aria-label': ariaLabel }: ToolbarProps) {
  const t = useMessages('common', commonText);
  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      onKeyDown={onToolbarKeyDown}
      className="oui:flex oui:min-w-0 oui:items-center oui:gap-2 oui:overflow-x-auto oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]"
    >
      {groups.map((group, index) => (
        <div key={`group-${String(index + 1)}`} className="oui:flex oui:items-center oui:gap-1">
          {index > 0 ? <Separator orientation="vertical" className="oui:mx-1 oui:h-6" /> : null}
          {group}
        </div>
      ))}
      {overflow ? (
        <Dropdown
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={t.moreActions}>
              <MoreHorizontal className="oui:size-4" />
            </Button>
          }
          sections={overflow}
        />
      ) : null}
    </div>
  );
}
