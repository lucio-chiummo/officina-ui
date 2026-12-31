import type { ClassNames } from 'react-day-picker';

export const dayPickerClassNames: Partial<ClassNames> = {
  root: 'oui:relative oui:w-full oui:text-[var(--color-fg-base)]',
  months: 'oui:pt-9 oui:flex oui:flex-col oui:gap-4 oui:sm:flex-row oui:sm:gap-5',
  month: 'oui:w-full oui:space-y-3',
  month_caption: 'oui:flex oui:h-8 oui:items-center oui:justify-center',
  caption_label:
    'oui:text-base oui:font-semibold oui:tracking-tight oui:text-[var(--color-fg-base)]',
  nav: 'oui:absolute oui:right-0 oui:top-0 oui:flex oui:items-center oui:gap-1',
  button_previous:
    'oui:inline-flex oui:size-8 oui:items-center oui:justify-center oui:rounded-md oui:border oui:border-transparent oui:text-[var(--color-accent)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/30',
  button_next:
    'oui:inline-flex oui:size-8 oui:items-center oui:justify-center oui:rounded-md oui:border oui:border-transparent oui:text-[var(--color-accent)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/30',
  month_grid: 'oui:w-full oui:border-collapse',
  weekdays: 'oui:mt-2 oui:grid oui:grid-cols-7',
  weekday: 'oui:py-1 oui:text-center oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]',
  weeks: 'oui:block',
  week: 'oui:mt-1 oui:grid oui:grid-cols-7',
  day: 'oui:flex oui:items-center oui:justify-center oui:p-0',
  day_button:
    'oui:inline-flex oui:size-9 oui:items-center oui:justify-center oui:rounded-full oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/30',
  selected:
    'oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)] oui:hover:bg-[var(--color-accent)] oui:focus-visible:ring-[var(--color-accent)]/40',
  today: 'oui:font-semibold oui:ring-1 oui:ring-[var(--color-accent)]/45',
  outside: 'oui:text-[var(--color-fg-muted)]/45',
  disabled: 'oui:cursor-not-allowed oui:text-[var(--color-fg-muted)]/30 oui:hover:bg-transparent',
  range_middle:
    'oui:bg-[var(--color-accent)]/14 oui:[&>.rdp-day_button]:rounded-none oui:[&>.rdp-day_button]:bg-transparent oui:[&>.rdp-day_button]:text-[var(--color-fg-base)]',
  range_start:
    'oui:bg-[var(--color-accent)]/14 oui:[&>.rdp-day_button]:rounded-full oui:[&>.rdp-day_button]:bg-[var(--color-accent)] oui:[&>.rdp-day_button]:text-[var(--color-accent-contrast)]',
  range_end:
    'oui:bg-[var(--color-accent)]/14 oui:[&>.rdp-day_button]:rounded-full oui:[&>.rdp-day_button]:bg-[var(--color-accent)] oui:[&>.rdp-day_button]:text-[var(--color-accent-contrast)]',
};
