import { cn } from '@lib/utils/cn';
/**
 * Field — labeled form-control wrapper. Reads errors from RHF context by name.
 */
import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { get, useFormContext, type FieldError } from 'react-hook-form';

type FieldProps = {
  /** Explicit id for the control; auto-generated when omitted. */
  id?: string;
  /** RHF field name — used to read validation errors from form context. */
  name?: string;
  /** Visible field label. */
  label: string;
  /** Helper text shown below the control. */
  hint?: string;
  /** Manual error message; overrides any RHF error for `name`. */
  error?: string | undefined;
  /** Marks the field required (adds the required indicator). */
  required?: boolean;
  /** Extra classes for the field wrapper. */
  className?: string;
  children:
    | ReactNode
    | ((props: {
        id: string;
        'aria-invalid': boolean;
        'aria-describedby': string;
        'aria-required'?: true;
      }) => ReactNode);
};

export function Field({
  id: providedId,
  name,
  label,
  hint,
  error: manualError,
  required,
  className,
  children,
}: FieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const ctx = useFormContext();
  // Not `errors[name]`: fields in objects and lists have names such as "address.city".
  const error = (name && ctx ? get(ctx.formState.errors, name) : undefined) as
    | FieldError
    | undefined;
  const errorMessage =
    manualError ?? (typeof error?.message === 'string' ? error.message : undefined);

  const describedBy = errorMessage ? errorId : hint ? hintId : '';
  // The asterisk is hidden from screen readers.
  const requiredProps = required ? { 'aria-required': true as const } : {};
  const childDescribedBy = isValidElement<{ 'aria-describedby'?: string }>(children)
    ? children.props['aria-describedby']
    : undefined;

  return (
    <div className={cn('oui:flex oui:flex-col oui:gap-1.5', className)}>
      <label htmlFor={id} className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
        {label}
        {required ? (
          <span className="oui:ms-1 oui:text-[var(--color-danger)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {typeof children === 'function'
        ? children({
            id,
            'aria-invalid': Boolean(errorMessage),
            'aria-describedby': describedBy,
            ...requiredProps,
          })
        : isValidElement(children)
          ? cloneElement(children as ReactElement<Record<string, unknown>>, {
              id,
              'aria-invalid': Boolean(errorMessage),
              'aria-describedby': cn(childDescribedBy, describedBy) || undefined,
              ...requiredProps,
            })
          : children}
      {hint && !errorMessage ? (
        <p id={hintId} className="oui:text-xs oui:text-[var(--color-fg-muted)]">
          {hint}
        </p>
      ) : null}
      {errorMessage ? (
        <p id={errorId} role="alert" className="oui:text-xs oui:text-[var(--color-danger)]">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
