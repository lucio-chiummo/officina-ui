import { useMessages, useOfficina } from '@lib/i18n/context';
import { ganttText } from '@lib/i18n/messages';
import { LocalText } from '@lib/LocalText';
import { useHydrated } from '@lib/useHydrated';
import { cn } from '@lib/utils/cn';
import { validDate } from '@lib/utils/valid-date';
import { differenceInCalendarDays, format, max, min } from 'date-fns';

export interface GanttItem {
  id: string;
  label: string;
  /** Without a valid start and end, the item has a name but no bar. */
  start: Date;
  end: Date;
  color?: string;
}

export interface GanttChartProps {
  items: GanttItem[];
  className?: string;
}

export function GanttChart({ items, className }: GanttChartProps) {
  const t = useMessages('gantt', ganttText);
  const { dateLocale } = useOfficina();
  const isHydrated = useHydrated();
  if (items.length === 0)
    return (
      <div className="oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:p-4 oui:text-sm oui:text-[var(--color-fg-muted)]">
        {t.empty}
      </div>
    );
  const dated = items.filter((item) => validDate(item.start) && validDate(item.end));
  const start = min(dated.map((item) => item.start));
  const day = (date: Date) =>
    format(date, 'MMM d', dateLocale ? { locale: dateLocale } : undefined);
  // An end can be before its start, by mistake.
  const totalDays =
    Math.max(...dated.map((item) => differenceInCalendarDays(max([item.start, item.end]), start))) +
    1;

  return (
    <div
      className={cn(
        'oui:overflow-auto oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4',
        className,
      )}
    >
      <div className="oui:mb-3 oui:text-xs oui:text-[var(--color-fg-muted)]">
        {dated.length > 0 ? <LocalText>{`${day(start)} - ${t.days(totalDays)}`}</LocalText> : null}
      </div>
      <div className="oui:space-y-3">
        {items.map((item) => {
          const hasBar = dated.includes(item);
          const left = (differenceInCalendarDays(item.start, start) / totalDays) * 100;
          const width =
            (Math.max(1, differenceInCalendarDays(item.end, item.start) + 1) / totalDays) * 100;
          return (
            <div
              key={item.id}
              className="oui:grid oui:grid-cols-[10rem_1fr] oui:items-center oui:gap-3"
            >
              <span className="oui:truncate oui:text-sm oui:text-[var(--color-fg-base)]">
                {item.label}
                {/* The bar says this to people who see it. */}
                {hasBar ? (
                  <LocalText className="oui:sr-only">{`, ${day(item.start)} – ${day(item.end)}`}</LocalText>
                ) : null}
              </span>
              <div className="oui:h-7 oui:rounded oui:bg-[var(--color-bg-muted)]">
                {hasBar ? (
                  <div
                    // Placed by local days, which the server counts in its own time zone.
                    key={String(isHydrated)}
                    className="oui:h-7 oui:rounded oui:bg-[var(--color-accent)]"
                    style={{
                      marginInlineStart: `${left}%`,
                      width: `${width}%`,
                      background: item.color,
                    }}
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
