import type { ReactNode } from 'react';

import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react';
import { ChevronDown } from 'lucide-react';

export type CollapsibleProps = {
  /** Clickable header that toggles the panel. */
  title: ReactNode;
  /** Collapsible content. */
  children: ReactNode;
  /** Whether the panel starts open. */
  defaultOpen?: boolean;
};

export function Collapsible({ title, children, defaultOpen }: CollapsibleProps) {
  return (
    <Disclosure {...(defaultOpen !== undefined ? { defaultOpen } : {})}>
      <div className="oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)]">
        <DisclosureButton className="oui:group oui:flex oui:w-full oui:items-center oui:justify-between oui:gap-3 oui:px-3 oui:py-2 oui:text-start oui:text-sm oui:font-medium">
          <span className="oui:min-w-0">{title}</span>
          <ChevronDown className="oui:size-4 oui:shrink-0 oui:transition-transform oui:group-data-[open]:rotate-180" />
        </DisclosureButton>
        <DisclosurePanel className="oui:border-t oui:border-[var(--color-border)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-muted)]">
          {children}
        </DisclosurePanel>
      </div>
    </Disclosure>
  );
}
