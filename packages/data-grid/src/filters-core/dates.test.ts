import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import type { FilterFieldDef, FilterOperator } from './types';

import { toDay, toSpan } from './dates';
import { filterRows } from './predicate';

type Row = { at: string | Date };
const fields: FilterFieldDef<Row>[] = [{ id: 'at', label: 'At', type: 'date' }];

const zone = process.env.TZ;
afterAll(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});
afterEach(() => {
  vi.useRealTimers();
});

const keep = (rows: Row[], op: FilterOperator, value: unknown) =>
  filterRows(
    rows,
    {
      root: { id: 'r', combinator: 'AND', conditions: [{ id: 'c', field: 'at', op, value }] },
    },
    fields,
  );

describe.each(['Europe/Rome', 'America/Los_Angeles', 'Pacific/Auckland', 'UTC'])('in %s', (tz) => {
  const inZone = (test: () => void) => () => {
    process.env.TZ = tz;
    test();
  };

  it(
    'keeps the day that was picked',
    inZone(() => {
      expect(toDay(new Date(2026, 2, 2))).toBe('2026-03-02');
      expect(toDay(new Date(2026, 2, 2, 23, 59))).toBe('2026-03-02');
      expect(toDay('2026-03-02')).toBe('2026-03-02');
      expect(toDay('not a date')).toBe('');
    }),
  );

  it(
    'includes all of the last day of a range',
    inZone(() => {
      const first = { at: new Date(2026, 2, 2) };
      const last = { at: new Date(2026, 2, 4, 23, 30) };
      const days = { at: '2026-03-04' };
      const rows = [{ at: new Date(2026, 2, 1, 23, 59) }, first, last, days, { at: '2026-03-05' }];
      expect(keep(rows, 'between', ['2026-03-02', '2026-03-04'])).toEqual([first, last, days]);
    }),
  );

  it(
    'takes before and after as before and after the whole day',
    inZone(() => {
      const before = { at: new Date(2026, 2, 1, 23, 59) };
      const same = { at: new Date(2026, 2, 2, 15) };
      const after = { at: new Date(2026, 2, 3) };
      const rows = [before, same, after];
      expect(keep(rows, 'before', '2026-03-02')).toEqual([before]);
      expect(keep(rows, 'after', '2026-03-02')).toEqual([after]);
    }),
  );

  it(
    'takes today as the calendar day, not the last 24 hours',
    inZone(() => {
      vi.setSystemTime(new Date(2026, 2, 2, 9));
      const yesterday = { at: new Date(2026, 2, 1, 20) };
      const later = { at: new Date(2026, 2, 2, 17) };
      const day = { at: '2026-03-02' };
      expect(keep([yesterday, later, day], 'relative', 'today')).toEqual([later, day]);
    }),
  );
});

it('compares exact moments when the filter has a time', () => {
  const rows = [{ at: '2026-03-02T10:00:00Z' }, { at: '2026-03-02T12:00:00Z' }];
  expect(keep(rows, 'after', '2026-03-02T11:00:00Z')).toEqual([rows[1]]);
});

it('knows that a day can have 23 hours', () => {
  process.env.TZ = 'Europe/Rome';
  const [start, end] = toSpan('2026-03-29')!;
  expect(end - start + 1).toBe(23 * 60 * 60 * 1000);
});
