import { useFieldLabel } from '@lib/fieldLabel';
import { useMessages } from '@lib/i18n/context';
import { pinInputText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { OTPInput } from 'input-otp';
import { forwardRef, useInsertionEffect, type FocusEventHandler } from 'react';

/**
 * input-otp adds a <style> tag without a nonce, unless an element has this id. Its rules are in
 * pin-input.css instead, which a strict content security policy allows.
 */
function useNoStyleTag() {
  // Before the effect of OTPInput that looks for it.
  useInsertionEffect(() => {
    if (document.getElementById('input-otp-style')) return;
    const marker = document.createElement('meta');
    marker.id = 'input-otp-style';
    document.head.append(marker);
  }, []);
}

export type PinInputProps = {
  /** Current code value. */
  value: string;
  /** Called with the full code as digits are entered. */
  onChange: (value: string) => void;
  /** Number of input cells. Defaults to 6. */
  length?: number;
  /** Visible label above the inputs. */
  label?: string;
  disabled?: boolean;
  /** Mark the field invalid for validation styling. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Extra classes for the slot container. */
  className?: string;
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  /** Element id, applied to the underlying input. */
  id?: string;
  /** Form field name, for native form submission / form libraries. */
  name?: string;
  /** Marks the field as required for validation styling and `aria-required`. */
  required?: boolean;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
};

export const PinInput = forwardRef<HTMLInputElement, PinInputProps>(function PinInput(
  {
    value,
    onChange,
    length = 6,
    label: labelProp,
    disabled,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    className,
    'aria-describedby': ariaDescribedby,
    'aria-labelledby': labelledBy,
    'aria-required': ariaRequired,
    id,
    name,
    required,
    onBlur,
    onFocus,
  },
  ref,
) {
  useNoStyleTag();
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const t = useMessages('pinInput', pinInputText);
  const label = labelProp ?? t.label;
  return (
    <OTPInput
      ref={ref}
      id={id}
      name={name}
      value={value}
      onChange={onChange}
      maxLength={length}
      noScriptCSSFallback={null}
      // Codes are often written in groups, as "123 456" or "123-456".
      pasteTransformer={(text) => text.replace(/[\s\p{Pd}]/gu, '')}
      disabled={disabled}
      required={required}
      aria-label={label}
      aria-labelledby={labelProp ? undefined : ariaLabelledBy}
      aria-required={(required ?? ariaRequired) ? true : undefined}
      aria-invalid={invalid ? true : undefined}
      aria-describedby={ariaDescribedby}
      onBlur={onBlur}
      onFocus={onFocus}
      containerClassName={cn('oui:flex oui:gap-2', className)}
      render={({ slots }) => (
        <>
          {slots.map((slot, index) => (
            <div
              key={`slot-${String(index + 1)}`}
              className={cn(
                'oui:flex oui:size-10 oui:items-center oui:justify-center oui:rounded-md oui:border oui:bg-[var(--color-bg-base)] oui:text-sm oui:font-semibold',
                invalid
                  ? 'oui:border-[var(--color-danger)]'
                  : 'oui:border-[var(--color-border-input)]',
                slot.isActive &&
                  'oui:ring-3 oui:ring-[var(--color-accent)]/15 oui:forced-colors:outline-2 oui:forced-colors:outline-[Highlight]',
                slot.isActive && !invalid && 'oui:border-[var(--color-accent)]',
                disabled && 'oui:opacity-50',
              )}
            >
              {slot.char}
              {slot.hasFakeCaret ? (
                <span className="oui:h-5 oui:w-px oui:animate-pulse oui:bg-[var(--color-fg-base)]" />
              ) : null}
            </div>
          ))}
        </>
      )}
    />
  );
});
