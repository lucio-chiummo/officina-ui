import type { Locale } from 'date-fns';

import { format, getDay, parse, startOfWeek } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import { dateFnsLocalizer, type DateLocalizer } from 'react-big-calendar';

const cache = new WeakMap<Locale, DateLocalizer>();

/** A react-big-calendar localizer for one date-fns locale. Pass its `code` as `culture`. */
export function localizerFor(locale: Locale = enUS): { localizer: DateLocalizer; culture: string } {
  const culture = locale.code ?? 'en-US';
  let localizer = cache.get(locale);
  if (!localizer) {
    localizer = dateFnsLocalizer({
      format,
      parse,
      startOfWeek,
      getDay,
      locales: { [culture]: locale },
    });
    cache.set(locale, localizer);
  }
  return { localizer, culture };
}
