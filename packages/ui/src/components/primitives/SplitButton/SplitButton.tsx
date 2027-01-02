import type { ReactNode } from 'react';

import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Button, type ButtonProps } from '@primitives/Button';
import { Dropdown } from '@primitives/Dropdown';
import { ChevronDown } from 'lucide-react';

export interface SplitButtonAction {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
}

export interface SplitButtonProps extends Omit<ButtonProps, 'children'> {
  /** Label for the primary (left) button. */
  label: ReactNode;
  /** Secondary actions shown in the attached dropdown. */
  actions: SplitButtonAction[];
}

export function SplitButton({
  label,
  actions,
  onClick,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: SplitButtonProps) {
  const t = useMessages('common', commonText);
  return (
    <div className="oui:relative oui:inline-flex">
      <Button
        {...props}
        variant={variant}
        size={size}
        onClick={onClick}
        className={cn('oui:rounded-e-none', className)}
      >
        {label}
      </Button>
      <Dropdown
        trigger={
          <Button
            variant={variant}
            size={size === 'sm' || size === 'lg' ? size : 'md'}
            disabled={props.disabled}
            aria-label={t.moreActions}
            className="oui:rounded-s-none oui:border-s-white/20 oui:px-2"
          >
            <ChevronDown className="oui:size-4" aria-hidden />
          </Button>
        }
        sections={[
          {
            items: actions.map(({ label: name, onSelect, disabled }) => ({
              label: name,
              onClick: onSelect,
              ...(disabled === undefined ? {} : { disabled }),
            })),
          },
        ]}
      />
    </div>
  );
}
