import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  MenuSection,
  MenuHeading,
  MenuSeparator,
} from '@headlessui/react';
import { useDoubleClickGuard } from '@lib/useDoubleClickGuard';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import {
  Fragment,
  isValidElement,
  useEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import { Button } from '../Button';

export type DropdownItem = {
  label: string;
  icon?: ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  href?: string;
};

export type DropdownSection = {
  heading?: string;
  items: DropdownItem[];
};

export type DropdownProps = {
  /** Opens the menu: a button, or the text and icons for one. */
  trigger: ReactNode;
  /** Grouped menu items, optionally with section headings. */
  sections: DropdownSection[];
  /** Menu alignment relative to the trigger. Defaults to `'end'`. */
  align?: 'start' | 'end';
  /** Extra classes for the menu panel. */
  className?: string;
};

/** Two items can have the same label, such as two people with the same name. */
function withKeys(items: DropdownItem[]) {
  const keys = uniqueKeys(items.map((item) => item.label));
  return items.map((item, index) => [keys[index], item] as const);
}

/** Calls `run` each time the menu opens. */
function OnOpen({ open, run }: { open: boolean; run: () => void }) {
  useEffect(() => {
    if (open) run();
  }, [open, run]);
  return null;
}

/**
 * Headless UI focuses the button two frames after an item is chosen, also when a dialog that the
 * item opened has the focus by then, but on its panel. This gives it back to the dialog.
 */
function keepFocusOff(button: HTMLButtonElement | null) {
  const giveBack = ({ relatedTarget }: FocusEvent) => {
    if (relatedTarget instanceof HTMLElement) relatedTarget.focus({ preventScroll: true });
  };
  button?.addEventListener('focus', giveBack);
  const wait = (frames: number) => {
    if (frames > 0) requestAnimationFrame(() => wait(frames - 1));
    else button?.removeEventListener('focus', giveBack);
  };
  wait(3);
}

export function Dropdown({ trigger, sections, align = 'end', className }: DropdownProps) {
  const { isSecondClick, reset } = useDoubleClickGuard();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sectionKeys = uniqueKeys(
    sections.map(({ heading, items }) => heading ?? items.map((item) => item.label).join('-')),
  );
  return (
    <Menu as="div" className={cn('oui:relative oui:inline-block', className)}>
      {({ open }) => (
        <>
          <OnOpen open={open} run={reset} />
          <MenuButton as={Fragment} ref={buttonRef}>
            {isValidElement(trigger) && trigger.type !== Fragment ? (
              trigger
            ) : (
              <Button variant="secondary">{trigger}</Button>
            )}
          </MenuButton>

          <MenuItems
            anchor={{ to: `bottom ${align}`, gap: 6 }}
            className={cn(
              'oui:z-[9997] oui:min-w-[11.25rem] oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)]',
              'oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-xl)]',
              'oui:focus:outline-none',
              'oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]',
              'oui:data-[closed]:opacity-0',
            )}
            transition
          >
            {sections.map((section, si) => (
              <MenuSection key={sectionKeys[si]}>
                {section.heading && (
                  <MenuHeading className="oui:px-2.5 oui:py-1.5 oui:text-[0.625rem] oui:font-semibold oui:tracking-wider oui:text-[var(--color-fg-subtle)] oui:uppercase">
                    {section.heading}
                  </MenuHeading>
                )}
                {withKeys(section.items).map(([key, item]) => (
                  <MenuItem
                    key={key}
                    {...(item.disabled !== undefined ? { disabled: item.disabled } : {})}
                  >
                    {({ focus, close }) => {
                      const base = cn(
                        'oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2.5 oui:py-1.5 oui:text-xs oui:font-medium',
                        'oui:transition-colors oui:duration-[var(--duration-fast)] oui:cursor-pointer',
                        focus &&
                          !item.danger &&
                          'oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)]',
                        focus &&
                          item.danger &&
                          'oui:bg-[var(--color-danger)] oui:text-[var(--color-danger-contrast)]',
                        !focus && item.danger && 'oui:text-[var(--color-danger-fg)]',
                        !focus && !item.danger && 'oui:text-[var(--color-fg-base)]',
                        item.disabled && 'oui:opacity-40 oui:cursor-not-allowed',
                      );
                      const choose = (event: MouseEvent) => {
                        if (isSecondClick(event)) {
                          event.preventDefault();
                          return;
                        }
                        if (!item.onClick) return;
                        if (!item.href) {
                          // First, so that a dialog the action opens gets the focus, and gives it
                          // back to the button rather than to an item that is gone.
                          flushSync(close);
                          buttonRef.current?.focus({ preventScroll: true });
                          keepFocusOff(buttonRef.current);
                        }
                        item.onClick();
                      };
                      return item.href ? (
                        <a href={item.href} onClick={choose} className={base}>
                          {item.icon && (
                            <span className="oui:inline-flex oui:size-4 oui:shrink-0 oui:items-center oui:justify-center oui:[&>svg]:size-4">
                              {item.icon}
                            </span>
                          )}
                          <span className="oui:flex-1">{item.label}</span>
                          {item.shortcut && (
                            <span className="oui:font-mono oui:text-[0.625rem] oui:opacity-60">
                              {item.shortcut}
                            </span>
                          )}
                        </a>
                      ) : (
                        <button type="button" onClick={choose} className={base}>
                          {item.icon && (
                            <span className="oui:inline-flex oui:size-4 oui:shrink-0 oui:items-center oui:justify-center oui:[&>svg]:size-4">
                              {item.icon}
                            </span>
                          )}
                          <span className="oui:flex-1 oui:text-start">{item.label}</span>
                          {item.shortcut && (
                            <span className="oui:font-mono oui:text-[0.625rem] oui:opacity-60">
                              {item.shortcut}
                            </span>
                          )}
                        </button>
                      );
                    }}
                  </MenuItem>
                ))}
                {si < sections.length - 1 && (
                  <MenuSeparator className="oui:my-1 oui:h-px oui:bg-[var(--color-border)]" />
                )}
              </MenuSection>
            ))}
          </MenuItems>
        </>
      )}
    </Menu>
  );
}
