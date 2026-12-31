import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

const gridColumns = {
  1: 'oui:grid-cols-1',
  2: 'oui:grid-cols-1 oui:md:grid-cols-2',
  3: 'oui:grid-cols-1 oui:md:grid-cols-3',
  4: 'oui:grid-cols-1 oui:sm:grid-cols-2 oui:xl:grid-cols-4',
} as const;

const actionAlign = {
  between: 'oui:justify-between',
  center: 'oui:justify-center',
  end: 'oui:justify-end',
  start: 'oui:justify-start',
} as const;

export type FormGridProps = ComponentPropsWithoutRef<'div'> & {
  columns?: keyof typeof gridColumns;
};

export function FormGrid({ children, className, columns = 2, ...props }: FormGridProps) {
  return (
    <div {...props} className={cn('oui:grid oui:gap-4', gridColumns[columns], className)}>
      {children}
    </div>
  );
}

export type FieldsetProps = Omit<ComponentPropsWithoutRef<'fieldset'>, 'title'> & {
  /** Fieldset legend / group title. */
  legend?: ReactNode;
  /** Supporting text shown under the legend. */
  description?: ReactNode;
  /** Number of grid columns for the contained fields. */
  columns?: keyof typeof gridColumns;
};

export function Fieldset({
  children,
  className,
  columns = 1,
  description,
  legend,
  ...props
}: FieldsetProps) {
  return (
    <fieldset
      {...props}
      className={cn(
        'oui:min-w-0 oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4',
        className,
      )}
    >
      {legend || description ? (
        <>
          {legend ? (
            <legend className="oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]">
              {legend}
            </legend>
          ) : null}
          {description ? (
            <p className="oui:mt-1 oui:text-xs oui:leading-5 oui:text-[var(--color-fg-muted)]">
              {description}
            </p>
          ) : null}
        </>
      ) : null}
      <FormGrid columns={columns} className={legend || description ? 'oui:mt-4' : undefined}>
        {children}
      </FormGrid>
    </fieldset>
  );
}

export type FormActionsProps = ComponentPropsWithoutRef<'div'> & {
  align?: keyof typeof actionAlign;
  sticky?: boolean;
};

export function FormActions({
  align = 'end',
  children,
  className,
  sticky,
  ...props
}: FormActionsProps) {
  return (
    <div
      {...props}
      className={cn(
        'oui:flex oui:flex-wrap oui:items-center oui:gap-2 oui:border-t oui:border-[var(--color-border)] oui:pt-4',
        actionAlign[align],
        sticky
          ? 'oui:sticky oui:bottom-0 oui:z-10 oui:-mx-4 oui:bg-[var(--color-bg-base)]/95 oui:px-4 oui:pb-4 oui:backdrop-blur'
          : undefined,
        className,
      )}
    >
      {children}
    </div>
  );
}
