import { cn } from '@lib/utils/cn';
import { ExternalLink } from 'lucide-react';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type PrimitiveLinkProps = ComponentPropsWithoutRef<'a'> & {
  /** Open in a new tab with safe rel attributes and an external icon. */
  external?: boolean;
  /** Use muted foreground colour instead of the accent. */
  muted?: boolean;
};

export const PrimitiveLink = forwardRef<HTMLAnchorElement, PrimitiveLinkProps>(function Link(
  { children, className, external, muted, rel, target, ...props },
  ref,
) {
  const nextTarget = external ? (target ?? '_blank') : target;
  const nextRel = external ? (rel ?? 'noreferrer') : rel;

  return (
    <a
      ref={ref}
      rel={nextRel}
      target={nextTarget}
      {...props}
      className={cn(
        'oui:inline-flex oui:min-w-0 oui:items-center oui:gap-1 oui:rounded-sm oui:font-medium oui:underline-offset-4 oui:transition-colors oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
        muted
          ? 'oui:text-[var(--color-fg-muted)] oui:hover:text-[var(--color-fg-base)]'
          : 'oui:text-[var(--color-accent-fg)] oui:hover:underline',
        className,
      )}
    >
      <span className="oui:min-w-0 oui:truncate">{children}</span>
      {external ? <ExternalLink className="oui:size-3 oui:shrink-0" aria-hidden="true" /> : null}
    </a>
  );
});
