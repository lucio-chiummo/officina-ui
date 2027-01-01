import type { Locale } from 'date-fns';

import { createContext, useContext, useMemo } from 'react';

import type { OfficinaMessages, PartialMessages } from './messages';

export type OfficinaSettings = {
  /** Translations of the built-in text. Groups left out stay in English. */
  messages: PartialMessages;
  /** BCP 47 language tag for numbers and times, such as `de-DE`. */
  locale?: string;
  /** date-fns locale for date components. */
  dateLocale?: Locale;
  /** Nonce for the `<style>` tags some components insert, for a strict content security policy. */
  nonce?: string;
};

export const OfficinaContext = createContext<OfficinaSettings>({ messages: {} });

/** The settings of the nearest OfficinaProvider, or the defaults. */
export function useOfficina(): OfficinaSettings {
  return useContext(OfficinaContext);
}

/**
 * One group of built-in text, such as `pagination`, in the language of the
 * nearest provider. Each component passes its own English defaults, so it
 * bundles only the text it uses.
 */
export function useMessages<Group extends keyof OfficinaMessages>(
  group: Group,
  defaults: OfficinaMessages[Group],
): OfficinaMessages[Group] {
  const overrides = useContext(OfficinaContext).messages[group];
  return useMemo(
    () => (overrides ? { ...defaults, ...overrides } : defaults),
    [defaults, overrides],
  );
}
