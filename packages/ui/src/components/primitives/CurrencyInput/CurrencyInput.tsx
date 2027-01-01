import { useOfficina } from '@lib/i18n/context';
import { forwardRef } from 'react';

import { NumberInput, type NumberInputProps } from '../NumberInput';

export type CurrencyInputProps = Omit<
  NumberInputProps,
  'prefix' | 'precision' | 'step' | 'ariaLabel'
> & {
  /** ISO 4217 currency code (e.g. "USD"). */
  currency: string;
  /** BCP 47 locale for the currency symbol, such as `'de-DE'`. Defaults to the user's locale. */
  locale?: string;
  /** Accessible name when no visible label is present. */
  ariaLabel?: string;
};

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  function CurrencyInput({ currency, locale: localeProp, ...props }, ref) {
    const settings = useOfficina();
    const locale = localeProp ?? settings.locale;
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency });
    const symbol =
      format.formatToParts(0).find((part) => part.type === 'currency')?.value ?? currency;
    // Two decimals for most currencies, none for the yen, three for the Kuwaiti dinar.
    const decimals = format.resolvedOptions().maximumFractionDigits ?? 2;
    return (
      <NumberInput
        ref={ref}
        {...props}
        prefix={symbol}
        precision={decimals}
        step={Number((10 ** -decimals).toFixed(decimals))}
      />
    );
  },
);
