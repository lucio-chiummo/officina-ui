import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

type PageSectionProps = {
  /** Heading of the section. */
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function PageSection({
  title,
  description,
  actions,
  children,
  className,
}: PageSectionProps) {
  return (
    <section
      className={cn(
        'oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-6 oui:shadow-sm',
        className,
      )}
    >
      {(title || actions) && (
        <div className="oui:mb-4 oui:flex oui:items-start oui:justify-between oui:gap-3 oui:max-sm:flex-wrap">
          <div>
            {title ? (
              <h2 className="oui:text-base oui:font-semibold oui:text-[var(--color-fg-base)]">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="oui:mt-0.5 oui:text-sm oui:text-[var(--color-fg-muted)]">
                {description}
              </p>
            ) : null}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
