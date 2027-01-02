import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';
import { type ComponentPropsWithoutRef, type ElementType } from 'react';

const typographyVariants = cva('oui:min-w-0 oui:text-[var(--color-fg-base)]', {
  variants: {
    align: {
      center: 'oui:text-center',
      end: 'oui:text-end',
      justify: 'oui:text-justify',
      left: 'oui:text-start',
      right: 'oui:text-end',
      start: 'oui:text-start',
    },
    gutterBottom: {
      true: 'oui:mb-2',
    },
    leading: {
      normal: 'oui:leading-normal',
      relaxed: 'oui:leading-6',
      tight: 'oui:leading-tight',
    },
    noWrap: {
      true: 'oui:truncate',
    },
    tone: {
      muted: 'oui:text-[var(--color-fg-muted)]',
      base: 'oui:text-[var(--color-fg-base)]',
      subtle: 'oui:text-[var(--color-fg-subtle)]',
      accent: 'oui:text-[var(--color-accent-fg)]',
      danger: 'oui:text-[var(--color-danger-fg)]',
      success: 'oui:text-[var(--color-success-fg)]',
      warning: 'oui:text-[var(--color-warning-fg)]',
    },
    transform: {
      capitalize: 'oui:capitalize',
      lowercase: 'oui:lowercase',
      none: 'oui:normal-case',
      uppercase: 'oui:uppercase',
    },
    variant: {
      display: 'oui:text-4xl oui:font-semibold oui:tracking-tight',
      h1: 'oui:text-3xl oui:font-semibold oui:tracking-tight',
      h2: 'oui:text-2xl oui:font-semibold oui:tracking-tight',
      h3: 'oui:text-xl oui:font-semibold oui:tracking-tight',
      h4: 'oui:text-lg oui:font-semibold oui:tracking-tight',
      title: 'oui:text-base oui:font-semibold oui:tracking-tight',
      body: 'oui:text-sm',
      'body-sm': 'oui:text-xs',
      caption: 'oui:text-[0.6875rem]',
      overline: 'oui:text-[0.625rem] oui:font-semibold oui:uppercase oui:tracking-wide',
      code: 'oui:font-mono oui:text-xs',
    },
    weight: {
      bold: 'oui:font-bold',
      medium: 'oui:font-medium',
      regular: 'oui:font-normal',
      semibold: 'oui:font-semibold',
    },
  },
  defaultVariants: {
    tone: 'base',
    variant: 'body',
  },
});

const defaultElement = {
  body: 'p',
  'body-sm': 'p',
  caption: 'span',
  code: 'code',
  display: 'h1',
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  overline: 'p',
  title: 'p',
} as const;

const lineClampClass = {
  1: 'oui:line-clamp-1',
  2: 'oui:line-clamp-2',
  3: 'oui:line-clamp-3',
  4: 'oui:line-clamp-4',
  5: 'oui:line-clamp-5',
  6: 'oui:line-clamp-6',
} as const;

export type TypographyProps = ComponentPropsWithoutRef<'p'> &
  VariantProps<typeof typographyVariants> & {
    /** Render as a different element/component while keeping the styles. */
    as?: ElementType;
    /** Truncate after N lines with an ellipsis. */
    lineClamp?: keyof typeof lineClampClass;
  };

export function Typography({
  align,
  as,
  className,
  gutterBottom,
  leading,
  lineClamp,
  noWrap,
  tone,
  transform,
  variant = 'body',
  weight,
  ...props
}: TypographyProps) {
  const Component = as ?? defaultElement[variant ?? 'body'];
  return (
    <Component
      {...props}
      className={cn(
        typographyVariants({
          align,
          gutterBottom,
          leading,
          noWrap,
          tone,
          transform,
          variant,
          weight,
        }),
        !noWrap && lineClamp ? lineClampClass[lineClamp] : undefined,
        className,
      )}
    />
  );
}
