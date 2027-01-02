import { Disclosure, DisclosureButton, DisclosurePanel, Transition } from '@headlessui/react';
import { cn } from '@lib/utils/cn';
import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps {
  /** Panel definitions. */
  items: AccordionItem[];
  /**
   * Ids of panels open on first render. Without it, a single-open accordion opens the first one:
   * pass an empty list to start with all of them closed.
   */
  defaultOpenIds?: string[];
  /** Allow more than one panel open at a time. */
  allowMultiple?: boolean;
  className?: string;
}

export function Accordion({
  items,
  defaultOpenIds,
  allowMultiple = true,
  className,
}: AccordionProps) {
  const rootClassName = cn(
    'oui:space-y-2 oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-2',
    className,
  );

  // Only one can be open, so only the first of them. Once: an item that is added above it later
  // would open next to it.
  const wantedId = (
    defaultOpenIds ? items.find((item) => defaultOpenIds.includes(item.id)) : items[0]
  )?.id;
  const [openId, setOpenId] = useState(wantedId);
  if (openId === undefined && wantedId !== undefined) setOpenId(wantedId);

  if (allowMultiple) {
    return (
      <div className={rootClassName}>
        {items.map((item) => (
          <Disclosure key={item.id} defaultOpen={defaultOpenIds?.includes(item.id) ?? false}>
            {({ open }) => (
              <div
                className={cn(
                  'oui:overflow-hidden oui:rounded-md oui:border oui:border-transparent oui:transition-[background-color,border-color,box-shadow] oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]',
                  open
                    ? 'oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)]/45 oui:shadow-[var(--shadow-xs)]'
                    : 'oui:hover:bg-[var(--color-bg-muted)]/55',
                )}
              >
                <DisclosureButton
                  disabled={Boolean(item.disabled)}
                  className="oui:group oui:flex oui:w-full oui:items-center oui:justify-between oui:gap-3 oui:px-4 oui:py-3 oui:text-start oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)] oui:transition-colors oui:focus-visible:-outline-offset-2 oui:disabled:cursor-not-allowed oui:disabled:opacity-50"
                >
                  <span className="oui:min-w-0">{item.title}</span>
                  <span className="oui:grid oui:size-7 oui:shrink-0 oui:place-items-center oui:rounded-full oui:text-[var(--color-fg-muted)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:group-hover:bg-[var(--color-bg-base)] oui:group-hover:text-[var(--color-fg-base)]">
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        'oui:size-4 oui:transition-transform oui:duration-[var(--motion-base)] oui:ease-[var(--ease-emphasized)]',
                        open && 'oui:rotate-180 oui:text-[var(--color-accent)]',
                      )}
                    />
                  </span>
                </DisclosureButton>
                <Transition
                  show={open}
                  enter="oui:transition oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]"
                  enterFrom="oui:-translate-y-1 oui:opacity-0"
                  enterTo="oui:translate-y-0 oui:opacity-100"
                  leave="oui:transition oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]"
                  leaveFrom="oui:translate-y-0 oui:opacity-100"
                  leaveTo="oui:-translate-y-1 oui:opacity-0"
                >
                  <DisclosurePanel
                    static
                    className="oui:border-t oui:border-[var(--color-border)] oui:px-4 oui:pt-3 oui:pb-4 oui:text-sm oui:leading-6 oui:text-[var(--color-fg-muted)]"
                  >
                    {item.content}
                  </DisclosurePanel>
                </Transition>
              </div>
            )}
          </Disclosure>
        ))}
      </div>
    );
  }

  return (
    <div data-accordion className={rootClassName}>
      {items.map((item) => (
        <Disclosure key={item.id} defaultOpen={item.id === openId}>
          {({ open }) => (
            <div
              className={cn(
                'oui:overflow-hidden oui:rounded-md oui:border oui:border-transparent oui:transition-[background-color,border-color,box-shadow] oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]',
                open
                  ? 'oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)]/45 oui:shadow-[var(--shadow-xs)]'
                  : 'oui:hover:bg-[var(--color-bg-muted)]/55',
              )}
            >
              <DisclosureButton
                disabled={Boolean(item.disabled)}
                onClick={(event) => {
                  if (open) return;
                  const root = event.currentTarget.closest('[data-accordion]');
                  for (const button of root?.querySelectorAll<HTMLButtonElement>(
                    '[data-accordion-button="true"][aria-expanded="true"]',
                  ) ?? [])
                    // Leave the accordions inside a panel alone.
                    if (button.closest('[data-accordion]') === root) button.click();
                }}
                data-accordion-button="true"
                className="oui:group oui:flex oui:w-full oui:items-center oui:justify-between oui:gap-3 oui:px-4 oui:py-3 oui:text-start oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)] oui:transition-colors oui:focus-visible:-outline-offset-2 oui:disabled:cursor-not-allowed oui:disabled:opacity-50"
              >
                <span className="oui:min-w-0">{item.title}</span>
                <span className="oui:grid oui:size-7 oui:shrink-0 oui:place-items-center oui:rounded-full oui:text-[var(--color-fg-muted)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:group-hover:bg-[var(--color-bg-base)] oui:group-hover:text-[var(--color-fg-base)]">
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'oui:size-4 oui:transition-transform oui:duration-[var(--motion-base)] oui:ease-[var(--ease-emphasized)]',
                      open && 'oui:rotate-180 oui:text-[var(--color-accent)]',
                    )}
                  />
                </span>
              </DisclosureButton>
              <Transition
                show={open}
                enter="oui:transition oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]"
                enterFrom="oui:-translate-y-1 oui:opacity-0"
                enterTo="oui:translate-y-0 oui:opacity-100"
                leave="oui:transition oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]"
                leaveFrom="oui:translate-y-0 oui:opacity-100"
                leaveTo="oui:-translate-y-1 oui:opacity-0"
              >
                <DisclosurePanel
                  static
                  className="oui:border-t oui:border-[var(--color-border)] oui:px-4 oui:pt-3 oui:pb-4 oui:text-sm oui:leading-6 oui:text-[var(--color-fg-muted)]"
                >
                  {item.content}
                </DisclosurePanel>
              </Transition>
            </div>
          )}
        </Disclosure>
      ))}
    </div>
  );
}
