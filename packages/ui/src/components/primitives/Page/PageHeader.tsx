import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

import { Breadcrumb } from '../Breadcrumb';

type Crumb = { label: string; href?: string };

type PageHeaderProps = {
  /** Page title shown as the heading. */
  title: string;
  /** Supporting text below the title. */
  description?: string;
  /** Breadcrumb trail rendered above the title. */
  breadcrumbs?: Crumb[];
  /** Action controls pinned to the right of the header. */
  actions?: ReactNode;
  /** Extra classes for the header container. */
  className?: string;
};

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('oui:flex oui:flex-col oui:gap-3 oui:pb-6', className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumb items={breadcrumbs} /> : null}
      <div className="oui:flex oui:flex-wrap oui:items-start oui:justify-between oui:gap-3">
        <div className="oui:min-w-0">
          <h1 className="oui:text-2xl oui:font-semibold oui:tracking-tight oui:text-[var(--color-fg-base)]">
            {title}
          </h1>
          {description ? (
            <p className="oui:mt-1 oui:text-sm oui:text-[var(--color-fg-muted)]">{description}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="oui:flex oui:max-w-full oui:shrink-0 oui:flex-wrap oui:items-center oui:gap-2">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
