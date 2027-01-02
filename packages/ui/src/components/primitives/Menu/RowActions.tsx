import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { type ReactNode } from 'react';

import { IconButton } from '../Button';
import { buttonVariants } from '../Button/buttonVariants';
import { Tooltip } from '../Tooltip';
import { ActionMenu, type ActionMenuItem } from './ActionMenu';

export type RowAction = {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
};

export type RowActionsProps = {
  /** Row actions; the first `max` show inline, the rest fold into a menu. */
  actions: RowAction[];
  /** Number of actions shown inline before collapsing the rest into a menu. */
  max?: number;
  /** Size of the action buttons. Defaults to `'sm'`. */
  size?: 'sm' | 'md';
  /** Accessible label for the overflow menu trigger. */
  menuLabel?: string;
  /** Extra classes for the actions container. */
  className?: string;
};

/**
 * Compact action cluster for table rows and list items. Shows up to `max`
 * inline icon buttons (each with a tooltip), then collapses overflow into an
 * {@link ActionMenu}. Domain-neutral — it never imports table primitives.
 */
export function RowActions({
  actions,
  max = 3,
  size = 'sm',
  menuLabel: menuLabelProp,
  className,
}: RowActionsProps) {
  const t = useMessages('common', commonText);
  const menuLabel = menuLabelProp ?? t.moreActions;
  const inline = actions.slice(0, max);
  const keys = uniqueKeys(inline.map((action) => action.label));
  const overflow = actions.slice(max);

  const overflowItems: ActionMenuItem[] = overflow.map((action) => ({
    label: action.label,
    icon: action.icon,
    ...(action.onClick ? { onClick: action.onClick } : {}),
    ...(action.href ? { href: action.href } : {}),
    ...(action.danger ? { danger: action.danger } : {}),
    ...(action.disabled ? { disabled: action.disabled } : {}),
  }));

  return (
    <div className={cn('oui:flex oui:items-center oui:gap-0.5', className)}>
      {inline.map((action, index) =>
        action.href && !action.disabled ? (
          <Tooltip key={keys[index]} content={action.label}>
            <a
              href={action.href}
              aria-label={action.label}
              onClick={action.onClick}
              data-density-control="button"
              data-density-size={size === 'sm' ? 'icon-sm' : 'icon'}
              className={cn(
                buttonVariants({ variant: 'ghost', size: size === 'sm' ? 'icon-sm' : 'icon' }),
                'oui:shrink-0',
                action.danger && 'oui:text-[var(--color-danger-fg)]',
              )}
            >
              <span
                aria-hidden="true"
                className={size === 'sm' ? 'oui:[&>svg]:size-3.5' : 'oui:[&>svg]:size-4'}
              >
                {action.icon}
              </span>
            </a>
          </Tooltip>
        ) : (
          <IconButton
            key={keys[index]}
            icon={action.icon}
            size={size}
            variant="ghost"
            aria-label={action.label}
            tooltip={action.label}
            disabled={action.disabled}
            {...(action.onClick ? { onClick: action.onClick } : {})}
            className={action.danger ? 'oui:text-[var(--color-danger-fg)]' : undefined}
          />
        ),
      )}
      {overflow.length > 0 ? (
        <ActionMenu items={overflowItems} label={menuLabel} size={size} />
      ) : null}
    </div>
  );
}
