import type { ClassNames } from 'react-day-picker';

export const dayPickerClassNames: Partial<ClassNames> = {
  root: 'oui:relative oui:w-full oui:text-[var(--color-fg-base)]',
  months: 'oui:pt-9 oui:flex oui:flex-col oui:gap-4 oui:sm:flex-row oui:sm:gap-5',
  month: 'oui:w-full oui:space-y-3',
  month_caption: 'oui:flex oui:h-8 oui:items-center oui:justify-center',
  caption_label:
    'oui:text-base oui:font-semibold oui:tracking-tight oui:text-[var(--color-fg-base)]',
  nav: 'oui:absolute oui:end-0 oui:top-0 oui:flex oui:items-center oui:gap-1',
  button_previous:
    'oui:inline-flex oui:size-8 oui:items-center oui:justify-center oui:rounded-md oui:border oui:border-transparent oui:text-[var(--color-accent)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-2 oui:focus-visible:ring-offset-[var(--color-bg-base)]',
  button_next:
    'oui:inline-flex oui:size-8 oui:items-center oui:justify-center oui:rounded-md oui:border oui:border-transparent oui:text-[var(--color-accent)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-2 oui:focus-visible:ring-offset-[var(--color-bg-base)]',
  // React DayPicker's own rule to mirror it needs the class names that these replace.
  chevron: 'oui:inline-block oui:fill-[var(--color-fg-base)] oui:rtl:-scale-x-100',
  month_grid: 'oui:w-full oui:border-collapse',
  weekdays: 'oui:mt-2 oui:grid oui:grid-cols-7',
  weekday: 'oui:py-1 oui:text-center oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]',
  weeks: 'oui:block',
  week: 'oui:mt-1 oui:grid oui:grid-cols-7',
  day: 'oui:flex oui:items-center oui:justify-center oui:p-0',
  day_button:
    'oui:inline-flex oui:size-9 oui:items-center oui:justify-center oui:rounded-full oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-2 oui:focus-visible:ring-offset-[var(--color-bg-base)]',
  // These classes land on the cell, together for a day in a range. Rules for its button name the
  // button, and hover again, so that they win over the button's own colors.
  selected:
    'oui:[&>button]:bg-[var(--color-accent)] oui:[&>button]:text-[var(--color-accent-contrast)] oui:[&>button:hover]:bg-[var(--color-accent)]',
  today:
    'oui:[&>button]:border oui:[&>button]:border-[var(--color-accent)] oui:[&>button]:font-semibold',
  outside: 'oui:opacity-50',
  disabled: 'oui:opacity-40 oui:[&>button]:cursor-not-allowed oui:[&>button:hover]:bg-transparent',
  range_start: 'oui:rounded-s-full oui:bg-[var(--color-accent)]/14',
  range_middle:
    'oui:bg-[var(--color-accent)]/14 oui:[&>button]:bg-transparent! oui:[&>button]:text-[var(--color-fg-base)]!',
  range_end: 'oui:rounded-e-full oui:bg-[var(--color-accent)]/14',
};
