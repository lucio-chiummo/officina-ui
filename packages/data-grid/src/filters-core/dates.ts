/**
 * Date filters hold calendar days, such as "2026-03-02": what people pick, whatever their time zone.
 * `new Date('2026-03-02')` and `toISOString()` use UTC, which is another day for part of the world.
 */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (value: unknown): value is string => typeof value === 'string' && DAY.test(value);

/** The date a value stands for, with a day as its local midnight. `undefined` if it is none. */
export const toDate = (value: unknown): Date | undefined => {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value;
  if (typeof value !== 'number' && (typeof value !== 'string' || value === '')) return undefined;
  const date = new Date(isDay(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

/** The local calendar day of a value, as an input of type "date" takes it. Empty if it is no date. */
export const toDay = (value: unknown): string => {
  if (isDay(value)) return value;
  const date = toDate(value);
  if (!date) return '';
  const pad = (part: number, length = 2) => String(part).padStart(length, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * The first and last millisecond that a value covers: a whole day for a day, which has 23 or 25
 * hours twice a year, and a single moment for anything with a time.
 */
export const toSpan = (value: unknown): [number, number] | undefined => {
  const start = toDate(value);
  if (!start) return undefined;
  if (!isDay(value)) return [start.getTime(), start.getTime()];
  const next = new Date(start);
  next.setDate(next.getDate() + 1);
  return [start.getTime(), next.getTime() - 1];
};
