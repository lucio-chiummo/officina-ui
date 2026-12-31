import { forwardRef } from 'react';
import {
  PhoneInput as InternationalPhoneInput,
  type PhoneInputProps as BasePhoneInputProps,
  type PhoneInputRefType,
} from 'react-international-phone';
import 'react-international-phone/style.css';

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
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
};

export const PhoneInput = forwardRef<PhoneInputRefType, PhoneInputProps>(function PhoneInput(
  { id, invalid, 'aria-describedby': ariaDescribedby, ...props },
  ref,
) {
  return (
    <InternationalPhoneInput
      ref={ref}
      {...props}
      inputProps={{
        id,
        'aria-invalid': invalid ? true : undefined,
        'aria-describedby': ariaDescribedby,
      }}
      inputClassName="oui:!h-9 oui:!w-full oui:!border-0 oui:!bg-transparent oui:!text-sm oui:!text-[var(--color-fg-base)] oui:!outline-none"
      className={
        invalid
          ? 'oui:!flex oui:!h-9 oui:!rounded-md oui:!border oui:!border-[var(--color-danger)] oui:!bg-[var(--color-bg-base)] oui:focus-within:!ring-3 oui:focus-within:!ring-[var(--color-danger)]/15'
          : 'oui:!flex oui:!h-9 oui:!rounded-md oui:!border oui:!border-[var(--color-border-strong)] oui:!bg-[var(--color-bg-base)] oui:focus-within:!border-[var(--color-accent)] oui:focus-within:!ring-3 oui:focus-within:!ring-[var(--color-accent)]/15'
      }
      countrySelectorStyleProps={{
        buttonClassName:
          'oui:!h-9 oui:!border-0 oui:!bg-transparent oui:hover:!bg-[var(--color-bg-muted)]',
      }}
    />
  );
});
