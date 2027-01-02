import { useMessages, useOfficina } from '@lib/i18n/context';
import { ganttText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { differenceInCalendarDays, format, min } from 'date-fns';

export interface GanttItem {
  id: string;
  label: string;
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
  if (items.length === 0)
    return (
      <div className="oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:p-4 oui:text-sm oui:text-[var(--color-fg-muted)]">
        {t.empty}
      </div>
    );
  const start = min(items.map((item) => item.start));
  const day = (date: Date) =>
    format(date, 'MMM d', dateLocale ? { locale: dateLocale } : undefined);
  const totalDays = Math.max(...items.map((item) => differenceInCalendarDays(item.end, start))) + 1;

  return (
    <div
      className={cn(
        'oui:overflow-auto oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4',
        className,
      )}
    >
      <div className="oui:mb-3 oui:text-xs oui:text-[var(--color-fg-muted)]">
        {day(start)} - {t.days(totalDays)}
      </div>
      <div className="oui:space-y-3">
        {items.map((item) => {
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
                <span className="oui:sr-only">{`, ${day(item.start)} – ${day(item.end)}`}</span>
              </span>
              <div className="oui:h-7 oui:rounded oui:bg-[var(--color-bg-muted)]">
                <div
                  className="oui:h-7 oui:rounded oui:bg-[var(--color-accent)]"
                  style={{
                    marginInlineStart: `${left}%`,
                    width: `${width}%`,
                    background: item.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
