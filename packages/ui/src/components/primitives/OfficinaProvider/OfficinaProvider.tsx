import type { Locale } from 'date-fns';

import { OfficinaContext, useOfficina } from '@lib/i18n/context';
import { mergeMessages, type PartialMessages } from '@lib/i18n/messages';
import { useMemo, type ReactNode } from 'react';

export type OfficinaProviderProps = {
  children?: ReactNode;
  /** Translations of the built-in text, such as `{ pagination: { next: 'Weiter' } }`. What you leave out stays as it was. */
  messages?: PartialMessages;
  /** BCP 47 language tag for numbers, currencies and times, such as `'de-DE'`. Defaults to the user's. */
  locale?: string;
  /** date-fns locale for date pickers and calendars, such as `de` from `date-fns/locale/de`. Defaults to US English. */
  dateLocale?: Locale;
  /** Nonce for the `<style>` tags that `Editor`, `CodeEditor` and `Scrollbar` insert, when a content security policy requires one. */
  nonce?: string;
};

/**
 * Sets the language, number and date formats, and CSP nonce for every Officina
 * component inside it. Optional: without it, components use English. Nested
 * providers change only what they set.
 */
export function OfficinaProvider({
  children,
  messages,
  locale,
  dateLocale,
  nonce,
}: OfficinaProviderProps) {
  const parent = useOfficina();
  const value = useMemo(
    () => ({
      messages: messages ? mergeMessages(parent.messages, messages) : parent.messages,
      locale: locale ?? parent.locale,
      dateLocale: dateLocale ?? parent.dateLocale,
      nonce: nonce ?? parent.nonce,
    }),
    [parent, messages, locale, dateLocale, nonce],
  );
  return <OfficinaContext.Provider value={value}>{children}</OfficinaContext.Provider>;
}
