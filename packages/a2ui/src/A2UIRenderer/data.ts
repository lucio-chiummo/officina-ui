/** Where a relative path starts: the item of the list whose template is being drawn. */
export type Scope = { path: string; index: number } | undefined;

type Fields = Record<string, unknown>;

export const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads only what the agent sent, so that `constructor` or `__proto__` lead nowhere. */
export const own = (object: Fields, key: string): unknown =>
  Object.hasOwn(object, key) ? object[key] : undefined;

/** A JSON Pointer from the root of the data, whatever the scope. */
export function absolutePath(path: string, scope: Scope): string {
  const full = path.startsWith('/') ? path : `${scope?.path ?? ''}/${path === '.' ? '' : path}`;
  return full.replace(/\/{2,}/g, '/').replace(/\/$/, '');
}

/** No real data is nested deeper, and a path of a million parts would crash the page. */
const MAX_SEGMENTS = 50;

const segments = (path: string) =>
  path
    .split('/')
    .slice(1)
    .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));

/** The position a segment means in a list, or undefined. `-` is the place after the last item. */
function position(segment: string, list: unknown[]): number | undefined {
  if (segment === '-') return list.length;
  return /^(0|[1-9]\d*)$/.test(segment) ? Number(segment) : undefined;
}

export function getData(data: unknown, path: string): unknown {
  let value = data;
  for (const segment of segments(path)) {
    if (Array.isArray(value)) value = value[position(segment, value) ?? -1] as unknown;
    else if (isObject(value)) value = own(value, segment);
    else return undefined;
  }
  return value;
}

/**
 * Returns new data with a value at the path. `null` removes what is there, as the protocol says.
 * With `keepsItems` it stays in a list: a user who clears a field does not delete a row.
 */
export function setData(
  data: unknown,
  path: string,
  value: unknown,
  { keepsItems = false } = {},
): unknown {
  const set = (current: unknown, rest: string[]): unknown => {
    const [segment, ...deeper] = rest;
    if (segment === undefined) return value;
    const removes = value === null && deeper.length === 0;
    if (Array.isArray(current)) {
      const list = current as unknown[];
      const index = position(segment, list);
      // A far-away index would make a list with a billion gaps.
      if (index === undefined || index > list.length) return list;
      if (removes && !keepsItems) return list.filter((_, at) => at !== index);
      const next = [...list];
      next[index] = set(list[index], deeper);
      return next;
    }
    const object = isObject(current) ? current : {};
    if (removes)
      return Object.fromEntries(Object.entries(object).filter(([key]) => key !== segment));
    // A computed key, so `__proto__` becomes an ordinary field.
    return { ...object, [segment]: set(own(object, segment), deeper) };
  };
  const parts = segments(path);
  return parts.length > MAX_SEGMENTS ? data : set(data, parts);
}
