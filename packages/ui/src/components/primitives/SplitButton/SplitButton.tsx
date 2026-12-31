import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { Button, type ButtonProps } from '@primitives/Button';
import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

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
  ...props
}: SplitButtonProps) {
  const t = useMessages('common', commonText);
  const [open, setOpen] = useState(false);
  return (
    <div className="oui:relative oui:inline-flex">
      <Button
        {...props}
        variant={variant}
        size={size}
        onClick={onClick}
        className="oui:rounded-r-none"
      >
        {label}
      </Button>
      <Button
        variant={variant}
        size={size === 'lg' ? 'lg' : 'md'}
        aria-label={t.moreActions}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="oui:rounded-l-none oui:border-l-white/20 oui:px-2"
      >
        <ChevronDown className="oui:size-4" aria-hidden />
      </Button>
      {open ? (
        <div
          role="menu"
          className="oui:absolute oui:top-full oui:right-0 oui:z-20 oui:mt-1 oui:min-w-44 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-lg)]"
        >
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              role="menuitem"
              disabled={action.disabled}
              onClick={() => {
                action.onSelect();
                setOpen(false);
              }}
              className="oui:block oui:w-full oui:rounded oui:px-3 oui:py-2 oui:text-left oui:text-sm oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-muted)] oui:disabled:opacity-50"
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
