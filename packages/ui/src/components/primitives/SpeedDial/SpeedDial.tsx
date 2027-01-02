import { useMessages } from '@lib/i18n/context';
import { speedDialText } from '@lib/i18n/messages';
import { onMenuKeyDown } from '@lib/keyboard';
import { useEscape } from '@lib/useEscape';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { Plus } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { Button } from '../Button';

export type SpeedDialAction = {
  icon?: ReactNode;
  label: string;
  onClick: () => void;
};

export type SpeedDialProps = {
  /** Actions revealed when the dial expands. */
  actions: SpeedDialAction[];
  /** Accessible name for the trigger button. */
  ariaLabel?: string;
  className?: string;
  /** Custom trigger icon. Defaults to a plus. */
  icon?: ReactNode;
};

export function SpeedDial({ actions, ariaLabel: ariaLabelProp, className, icon }: SpeedDialProps) {
  const keys = uniqueKeys(actions.map((action) => action.label));
  const t = useMessages('speedDial', speedDialText);
  const ariaLabel = ariaLabelProp ?? t.open;
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  useEscape(open, close);

  useEffect(() => {
    if (open) menuRef.current?.querySelector('button')?.focus();
  }, [open]);

  return (
    <div
      className={cn('oui:relative oui:inline-flex oui:flex-col oui:items-end oui:gap-2', className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        aria-label={ariaLabel}
        tabIndex={-1}
        onKeyDown={onMenuKeyDown}
        className={cn(
          'oui:flex oui:flex-col oui:items-end oui:gap-2 oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]',
          open
            ? 'oui:translate-y-0 oui:opacity-100 oui:transition-[opacity,transform]'
            : // Invisible, not only see-through: otherwise Tab stops at each hidden action.
              'oui:pointer-events-none oui:invisible oui:translate-y-2 oui:opacity-0 oui:transition-[opacity,transform,visibility]',
        )}
      >
        {actions.map((action, index) => (
          <button
            key={keys[index]}
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => {
              // First, so that the action can move the focus elsewhere.
              close();
              action.onClick();
            }}
            className="oui:inline-flex oui:items-center oui:gap-2 oui:rounded-full oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-xs oui:font-semibold oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-sm)] oui:transition-colors oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            {action.icon ? (
              <span className="oui:inline-flex oui:size-4 oui:shrink-0 oui:items-center oui:justify-center oui:[&>svg]:size-4">
                {action.icon}
              </span>
            ) : null}
            {action.label}
          </button>
        ))}
      </div>
      <Button
        ref={triggerRef}
        size="icon"
        aria-haspopup="menu"
        aria-controls={menuId}
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((current) => !current)}
      >
        {icon ?? (
          <Plus
            className={cn(
              'oui:size-5 oui:transition-transform oui:duration-[var(--motion-base)]',
              open && 'oui:rotate-45',
            )}
            aria-hidden="true"
          />
        )}
      </Button>
    </div>
  );
}
