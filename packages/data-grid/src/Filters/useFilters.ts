import { useMessages, useOfficina, filtersText } from '@officina/ui/internal';
import { nanoid } from 'nanoid';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  compilePredicate,
  countActiveConditions,
  DEFAULT_OPERATOR,
  filterRows,
  fromUrl,
  isGroup,
  isNullaryOp,
  isStateEmpty,
  toQueryParams,
  toUrl,
  validateState,
  type FilterCondition,
  type FilterDialect,
  type FilterFieldDef,
  type FilterGroup,
  type FilterMode,
  type FilterState,
} from '../filters-core';
import { toDate } from '../filters-core/dates';

export type UseFiltersOptions<TRow> = {
  fields: FilterFieldDef<TRow>[];
  mode: FilterMode;
  defaultState?: FilterState;
  urlKey?: string;
  dialect?: FilterDialect;
  onChange?: (state: FilterState) => void;
};

export type FilterChip = {
  id: string;
  label: string;
  onRemove: () => void;
};

export type UseFiltersReturn<TRow> = {
  state: FilterState;
  setState: (next: FilterState | ((prev: FilterState) => FilterState)) => void;
  addCondition: (field: string) => void;
  updateCondition: (id: string, patch: Partial<Omit<FilterCondition, 'id'>>) => void;
  removeCondition: (id: string) => void;
  clear: () => void;
  predicate: (row: TRow) => boolean;
  filter: (rows: TRow[]) => TRow[];
  queryParams: URLSearchParams;
  queryString: string;
  chips: FilterChip[];
  activeCount: number;
  encodedUrl: string;
  fields: FilterFieldDef<TRow>[];
  mode: FilterMode;
};

const emptyState = (): FilterState => ({
  root: { id: nanoid(), combinator: 'AND', conditions: [] },
});

const cloneState = (s: FilterState): FilterState => JSON.parse(JSON.stringify(s)) as FilterState;

const removeById = (group: FilterGroup, id: string): FilterGroup => ({
  ...group,
  conditions: group.conditions
    .filter((n) => n.id !== id)
    .map((n) => (isGroup(n) ? removeById(n, id) : n)),
});

const updateById = (
  group: FilterGroup,
  id: string,
  patch: Partial<Omit<FilterCondition, 'id'>>,
): FilterGroup => ({
  ...group,
  conditions: group.conditions.map((n) => {
    if (isGroup(n)) return updateById(n, id, patch);
    if (n.id !== id) return n;
    return { ...n, ...patch };
  }),
});

const readUrlState = (urlKey: string): FilterState | null => {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const encoded = params.get(urlKey);
  if (!encoded) return null;
  return fromUrl(encoded, () => nanoid());
};

const writeUrlState = (urlKey: string, encoded: string): void => {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (encoded) params.set(urlKey, encoded);
  else params.delete(urlKey);
  const qs = params.toString();
  const next = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  // Routers keep their own state there.
  window.history.replaceState(window.history.state, '', next);
};

const formatValue = <TRow>(
  field: FilterFieldDef<TRow>,
  value: unknown,
  words: { yes: string; no: string; relative: Record<string, string> },
  dates: Intl.DateTimeFormat,
): string => {
  if (field.format) return field.format(value);
  if (value == null) return '';
  if (field.type === 'date') {
    // A period such as "7d", or one or two dates.
    if (typeof value === 'string' && words.relative[value]) return words.relative[value];
    return (Array.isArray(value) ? value : [value])
      .map((item) => {
        const date = toDate(item);
        return date ? dates.format(date) : String(item);
      })
      .join(' – ');
  }
  if (Array.isArray(value)) {
    return value
      .map((v) => {
        const opt = field.options?.find((o) => o.value === v);
        return opt?.label ?? String(v);
      })
      .join(', ');
  }
  const opt = field.options?.find((o) => o.value === value);
  if (opt) return opt.label;
  if (typeof value === 'boolean') return value ? words.yes : words.no;
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  return JSON.stringify(value);
};

/** Comparisons read the same in every language. */
const OPERATOR_SYMBOL: Record<string, string> = { gt: '>', gte: '≥', lt: '<', lte: '≤' };

export function useFilters<TRow>(opts: UseFiltersOptions<TRow>): UseFiltersReturn<TRow> {
  const { fields, mode, defaultState, urlKey, dialect = 'rest', onChange } = opts;
  const t = useMessages('filters', filtersText);
  const { locale, dateLocale } = useOfficina();
  const language = locale ?? dateLocale?.code;

  const [rawState, setRawState] = useState<FilterState>(() => {
    if (urlKey) {
      const fromUrlState = readUrlState(urlKey);
      if (fromUrlState) return fromUrlState;
    }
    return defaultState ?? emptyState();
  });

  const state = rawState;
  const validated = useMemo(() => validateState(rawState, fields), [rawState, fields]);
  const encodedUrl = useMemo(() => toUrl(validated), [validated]);
  const onChangeRef = useRef(() => {});
  onChangeRef.current = () => onChange?.(validated);

  useEffect(() => {
    onChangeRef.current();
    // Not for `validated`, which is new whenever `fields` is, though the filters are the same.
  }, [encodedUrl]);

  useEffect(() => {
    if (!urlKey) return;
    const t = setTimeout(() => writeUrlState(urlKey, encodedUrl), 200);
    return () => clearTimeout(t);
  }, [encodedUrl, urlKey]);

  useEffect(() => {
    if (!urlKey || typeof window === 'undefined') return;
    const handler = () => {
      const next = readUrlState(urlKey);
      if (next) setRawState(next);
      else setRawState(emptyState());
    };
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, [urlKey]);

  const setState = useCallback((next: FilterState | ((prev: FilterState) => FilterState)) => {
    setRawState((prev) => (typeof next === 'function' ? next(prev) : next));
  }, []);

  const addCondition = useCallback(
    (fieldId: string) => {
      const field = fields.find((f) => f.id === fieldId);
      if (!field) return;
      const op = field.operators?.[0] ?? DEFAULT_OPERATOR[field.type];
      const cond: FilterCondition = {
        id: nanoid(),
        field: fieldId,
        op,
        value: isNullaryOp(op)
          ? undefined
          : op === 'in' || op === 'notIn' || op === 'between'
            ? []
            : '',
      };
      setRawState((prev) => {
        const next = cloneState(prev);
        next.root.conditions.push(cond);
        return next;
      });
    },
    [fields],
  );

  const updateCondition = useCallback((id: string, patch: Partial<Omit<FilterCondition, 'id'>>) => {
    setRawState((prev) => ({ root: updateById(prev.root, id, patch) }));
  }, []);

  const removeCondition = useCallback((id: string) => {
    setRawState((prev) => ({ root: removeById(prev.root, id) }));
  }, []);

  const clear = useCallback(() => {
    setRawState(emptyState());
  }, []);

  const predicate = useMemo(() => compilePredicate(validated, fields), [validated, fields]);
  const filter = useCallback(
    (rows: TRow[]) => filterRows(rows, validated, fields),
    [validated, fields],
  );

  const queryParams = useMemo(
    () => (mode === 'server' ? toQueryParams(validated, fields, dialect) : new URLSearchParams()),
    [mode, validated, fields, dialect],
  );

  const chips = useMemo<FilterChip[]>(() => {
    const out: FilterChip[] = [];
    const dates = new Intl.DateTimeFormat(language, { dateStyle: 'medium' });
    const walk = (group: FilterGroup) => {
      for (const node of group.conditions) {
        if (isGroup(node)) {
          walk(node);
          continue;
        }
        const field = fields.find((f) => f.id === node.field);
        if (!field) continue;
        const opLabel = OPERATOR_SYMBOL[node.op] ?? t.operators[node.op] ?? node.op;
        const label = isNullaryOp(node.op)
          ? `${field.label} ${opLabel}`
          : `${field.label} ${opLabel} ${formatValue(field, node.value, t, dates)}`;
        out.push({ id: node.id, label, onRemove: () => removeCondition(node.id) });
      }
    };
    walk(validated.root);
    return out;
  }, [validated, fields, removeCondition, t, language]);

  const activeCount = useMemo(() => countActiveConditions(validated), [validated]);

  return {
    state,
    setState,
    addCondition,
    updateCondition,
    removeCondition,
    clear,
    predicate: isStateEmpty(validated) ? () => true : predicate,
    filter,
    queryParams,
    queryString: queryParams.toString(),
    chips,
    activeCount,
    encodedUrl,
    fields,
    mode,
  };
}
