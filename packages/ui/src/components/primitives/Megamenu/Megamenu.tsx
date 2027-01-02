import type { ReactNode } from 'react';

import { CloseButton, Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { cn } from '@lib/utils/cn';

export type MegamenuColumn = {
  heading?: string;
  items: { label: string; description?: string; href: string; icon?: ReactNode }[];
};

type MegamenuProps = {
  /** Text label for the menu trigger. */
  trigger: string;
  /** Column groups of links shown in the open panel. */
  columns: MegamenuColumn[];
  /** Optional footer content below the columns. */
  footer?: ReactNode;
  /** Extra classes for the menu container. */
  className?: string;
};

export function Megamenu({ trigger, columns, footer, className }: MegamenuProps) {
  return (
    <Popover className={cn('oui:relative', className)}>
      <PopoverButton className="oui:rounded-md oui:px-3 oui:py-2 oui:text-sm oui:hover:bg-[var(--color-bg-muted)]">
        {trigger}
      </PopoverButton>
      <PopoverPanel
        anchor="bottom"
        className="oui:z-40 oui:mt-2 oui:w-[min(960px,90vw)] oui:rounded-xl oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-6 oui:shadow-xl"
      >
        <div className="oui:grid oui:gap-6 oui:sm:grid-cols-2 oui:lg:grid-cols-3">
          {columns.map((col, i) => (
            // eslint-disable-next-line react/no-array-index-key -- column order is the prop order
            <div key={i}>
              {col.heading ? (
                <div className="oui:mb-2 oui:text-xs oui:font-semibold oui:tracking-wider oui:text-[var(--color-fg-muted)] oui:uppercase">
                  {col.heading}
                </div>
              ) : null}
              <ul className="oui:space-y-1">
                {col.items.map((item) => (
                  <li key={`${item.label}-${item.href}`}>
                    {/* Closes the panel, which stays on screen when the link is on this page. */}
                    <CloseButton
                      as="a"
                      href={item.href}
                      className="oui:flex oui:items-start oui:gap-2 oui:rounded-md oui:p-2 oui:text-sm oui:hover:bg-[var(--color-bg-muted)]"
                    >
                      {item.icon}
                      <div>
                        <div className="oui:font-medium oui:text-[var(--color-fg-base)]">
                          {item.label}
                        </div>
                        {item.description ? (
                          <div className="oui:text-xs oui:text-[var(--color-fg-muted)]">
                            {item.description}
                          </div>
                        ) : null}
                      </div>
                    </CloseButton>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {footer ? (
          <div className="oui:mt-4 oui:border-t oui:border-[var(--color-border)] oui:pt-4">
            {footer}
          </div>
        ) : null}
      </PopoverPanel>
    </Popover>
  );
}
