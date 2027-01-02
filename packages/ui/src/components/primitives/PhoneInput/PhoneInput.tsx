import { useMessages } from '@lib/i18n/context';
import { phoneInputText } from '@lib/i18n/messages';
import { keepKey } from '@lib/keyboard';
import { cn } from '@lib/utils/cn';
import { forwardRef, useEffect, useRef, type KeyboardEvent } from 'react';
import {
  PhoneInput as InternationalPhoneInput,
  type PhoneInputProps as BasePhoneInputProps,
  type PhoneInputRefType,
} from 'react-international-phone';

import { flags } from './flags';

export type PhoneInputProps = Pick<
  BasePhoneInputProps,
  | 'value'
  | 'onChange'
  | 'disabled'
  | 'name'
  | 'placeholder'
  | 'defaultCountry'
  | 'required'
  | 'onBlur'
  | 'onFocus'
> & {
  /** Element id, applied to the underlying input. */
  id?: string;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  /** Accessible name of the number field, when no `<label>` points at it through `id`. */
  'aria-label'?: string;
};

export const PhoneInput = forwardRef<PhoneInputRefType, PhoneInputProps>(function PhoneInput(
  {
    id,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedby,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    value,
    ...props
  },
  ref,
) {
  const t = useMessages('phoneInput', phoneInputText);
  const rootRef = useRef<HTMLDivElement>(null);
  const countryButton = () => rootRef.current?.querySelector('button');

  // The library has no property for it.
  useEffect(() => countryButton()?.setAttribute('aria-label', t.country), [t.country]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || !(event.target as Element).closest('[role="listbox"]')) return;
    // The list closes when focus leaves it. Closed by the library, it would take the focus along.
    countryButton()?.focus();
    keepKey(event);
  };

  return (
    <div ref={rootRef} role="presentation" onKeyDownCapture={onKeyDown}>
      <InternationalPhoneInput
        ref={ref}
        {...props}
        // The library takes no null, which form libraries use for an empty field.
        value={value ?? ''}
        flags={flags}
        inputProps={{
          id,
          // On the input itself: the wrapper is not what assistive technology focuses.
          'aria-label': ariaLabel,
          'aria-invalid': invalid ? true : undefined,
          'aria-describedby': ariaDescribedby,
          'aria-required': (props.required ?? ariaRequired) ? true : undefined,
        }}
        inputClassName="oui:!h-9 oui:!w-full oui:!border-0 oui:!bg-transparent oui:!text-sm oui:!text-[var(--color-fg-base)] oui:not-forced-colors:!outline-none oui:forced-colors:focus-visible:![outline:2px_solid_Highlight]"
        className={cn(
          'oui:!flex oui:!h-9 oui:!rounded-md oui:!border oui:!bg-[var(--color-bg-base)]',
          props.disabled && 'oui:cursor-not-allowed oui:opacity-50',
          invalid
            ? 'oui:!border-[var(--color-danger)] oui:focus-within:!ring-2 oui:focus-within:!ring-[var(--color-danger)]'
            : 'oui:!border-[var(--color-border-input)] oui:focus-within:!border-[var(--color-accent)] oui:focus-within:!ring-3 oui:focus-within:!ring-[var(--color-accent)]/15',
        )}
        countrySelectorStyleProps={{
          buttonClassName:
            'oui:!h-9 oui:!border-0 oui:!bg-transparent oui:hover:!bg-[var(--color-bg-muted)]',
        }}
      />
    </div>
  );
});
