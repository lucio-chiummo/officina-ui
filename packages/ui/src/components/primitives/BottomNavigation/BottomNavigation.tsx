import { useMessages } from '@lib/i18n/context';
import { bottomNavigationText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { type ReactNode } from 'react';

export type BottomNavigationItem = {
  icon?: ReactNode;
  label: string;
  value: string;
};

export type BottomNavigationProps = {
  className?: string;
  /** Navigation destinations. */
  items: BottomNavigationItem[];
  /** Called with the value of the selected destination. */
  onChange: (value: string) => void;
  /** Value of the currently active destination. */
  value: string;
};

export function BottomNavigation({ className, items, onChange, value }: BottomNavigationProps) {
  const t = useMessages('bottomNavigation', bottomNavigationText);
  return (
    <nav
      aria-label={t.label}
      className={cn(
        'oui:grid oui:min-w-0 oui:grid-flow-col oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-xs)]',
        className,
      )}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            aria-current={selected ? 'page' : undefined}
            onClick={() => onChange(item.value)}
            className={cn(
              'oui:inline-flex oui:min-w-0 oui:flex-col oui:items-center oui:justify-center oui:gap-1 oui:rounded-md oui:px-2 oui:py-2 oui:text-xs oui:font-medium oui:transition-colors oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
              selected
                ? 'oui:bg-[var(--color-accent-muted)] oui:text-[var(--color-accent-fg)]'
                : 'oui:text-[var(--color-fg-muted)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)]',
            )}
          >
            {item.icon ? (
              <span className="oui:inline-flex oui:size-4 oui:shrink-0 oui:items-center oui:justify-center oui:[&>svg]:size-4">
                {item.icon}
              </span>
            ) : null}
            <span className="oui:max-w-full oui:truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
