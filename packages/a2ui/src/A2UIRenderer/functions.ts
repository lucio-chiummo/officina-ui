import type { Props } from './schema';

import { absolutePath, getData, isObject, own, type Scope } from './data';

/** What values are computed from. */
export type Env = {
  data: unknown;
  scope: Scope;
  catalogId: string | undefined;
  locale: string | undefined;
  /** Messages of the checks, in the user's language. */
  text: {
    callFailed: string;
    required: string;
    email: string;
    length: (min: number | undefined, max: number | undefined) => string;
    numeric: (min: number | undefined, max: number | undefined) => string;
  };
};

type CheckResult = { valid: boolean; message?: string };
type Fn = {
  description: string;
  returnType: 'string' | 'boolean' | 'validationResult' | 'void';
  args: Props;
  /** Only runs when the user clicks something. */
  requiresUserActivation?: true;
  /** Default: `rendererOnly`. The agent can call the others at any time, without a click. */
  allowedCallers?: 'rendererOrAgent';
  run: (args: Record<string, unknown>, env: Env) => unknown;
};

/** How deep function calls can be nested. */
export const MAX_DEPTH = 50;

const asNumber = (value: unknown): number | undefined => {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number) ? number : undefined;
};
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The data never changes in place, and a hundred components can show the same part of it. */
const written = new WeakMap<object, string>();

export function asText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value !== 'object') return JSON.stringify(value);
  let text = written.get(value);
  if (text === undefined) {
    try {
      text = JSON.stringify(value);
    } catch {
      text = ''; // Nested too deep.
    }
    written.set(value, text);
  }
  return text;
}

/** More than anyone reads in one place. Hundreds of components can show the same megabyte. */
const MAX_TEXT = 10_000;

/** Text to show. What the user enters is not cut, so it does not go through this. */
export function asShownText(value: unknown): string {
  const text = asText(value);
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
}

export function asBoolean(value: unknown): boolean {
  if (isObject(value)) return value['valid'] === true;
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  return typeof value === 'number' ? value !== 0 : value === true;
}

function asDate(value: unknown): Date | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  // A date without a time means that day where the user is, not midnight in London.
  const isDay = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(isDay ? `${value}T00:00` : value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const value = { kind: 'value', description: 'The value to check.', required: true } as const;
const limits = {
  min: { kind: 'number', description: 'The smallest allowed.' },
  max: { kind: 'number', description: 'The largest allowed.' },
} as const;
const within = (number: number | undefined, min: number | undefined, max: number | undefined) =>
  number !== undefined && number >= (min ?? -Infinity) && number <= (max ?? Infinity);

export const functions: Record<string, Fn> = {
  required: {
    description: 'Checks that a value is given. A checkbox must be checked.',
    returnType: 'validationResult',
    args: { value },
    run: ({ value }, { text }) => ({
      valid:
        value !== undefined &&
        value !== null &&
        value !== false &&
        !(typeof value === 'string' && value.trim() === '') &&
        !(Array.isArray(value) && value.length === 0),
      message: text.required,
    }),
  },
  email: {
    description: 'Checks that text looks like an email address. Empty text passes.',
    returnType: 'validationResult',
    args: { value },
    run: ({ value }, { text }) => ({
      valid: asText(value) === '' || /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(asText(value)),
      message: text.email,
    }),
  },
  length: {
    description: 'Checks the number of characters in text. Empty text passes.',
    returnType: 'validationResult',
    args: { value, ...limits },
    run: ({ value, min, max }, { text }) => {
      const [low, high] = [asNumber(min), asNumber(max)];
      return {
        valid: asText(value) === '' || within(asText(value).length, low, high),
        message: text.length(low, high),
      };
    },
  },
  numeric: {
    description: 'Checks that a value is a number in a range. No value passes.',
    returnType: 'validationResult',
    args: { value, ...limits },
    run: ({ value, min, max }, { text }) => {
      const [low, high] = [asNumber(min), asNumber(max)];
      return {
        valid: asText(value) === '' || within(asNumber(value), low, high),
        message: text.numeric(low, high),
      };
    },
  },
  and: {
    description: 'Whether all values are true.',
    returnType: 'boolean',
    args: { values: { kind: 'value', description: 'A list of conditions.', required: true } },
    run: ({ values }) => asList(values).every(asBoolean),
  },
  or: {
    description: 'Whether at least one value is true.',
    returnType: 'boolean',
    args: { values: { kind: 'value', description: 'A list of conditions.', required: true } },
    run: ({ values }) => asList(values).some(asBoolean),
  },
  not: {
    description: 'Whether the value is not true.',
    returnType: 'boolean',
    args: { value: { kind: 'boolean', description: 'The condition.', required: true } },
    run: ({ value }) => !asBoolean(value),
  },
  concat: {
    description: 'Joins text, paths and the results of other functions.',
    returnType: 'string',
    args: { values: { kind: 'value', description: 'A list of values to join.', required: true } },
    run: ({ values }) => {
      let text = '';
      for (const value of asList(values)) {
        if (text.length > MAX_TEXT) break;
        text += asText(value);
      }
      return asShownText(text);
    },
  },
  formatNumber: {
    description: "Writes a number the way the user's language does.",
    returnType: 'string',
    allowedCallers: 'rendererOrAgent',
    args: {
      value: { kind: 'number', description: 'The number.', required: true },
      decimals: { kind: 'number', description: 'How many decimals, from 0 to 10.' },
    },
    run: ({ value, decimals }, { locale }) => {
      const number = asNumber(value);
      const digits = asNumber(decimals);
      return number === undefined
        ? ''
        : new Intl.NumberFormat(
            locale,
            digits === undefined
              ? {}
              : { minimumFractionDigits: digits, maximumFractionDigits: digits },
          ).format(number);
    },
  },
  formatCurrency: {
    description: "Writes an amount of money the way the user's language does.",
    returnType: 'string',
    allowedCallers: 'rendererOrAgent',
    args: {
      value: { kind: 'number', description: 'The amount.', required: true },
      currency: { kind: 'string', description: 'ISO 4217 code, such as EUR.', required: true },
    },
    run: ({ value, currency }, { locale }) => {
      const number = asNumber(value);
      return number === undefined
        ? ''
        : new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: asText(currency),
          }).format(number);
    },
  },
  formatDate: {
    description: "Writes a date or time the way the user's language does.",
    returnType: 'string',
    allowedCallers: 'rendererOrAgent',
    args: {
      value: { kind: 'string', description: 'An ISO 8601 date or time.', required: true },
      show: { kind: 'enum', values: ['date', 'time', 'dateTime'], description: 'Default: date.' },
    },
    run: ({ value, show }, { locale }) => {
      const date = asDate(value);
      if (!date) return '';
      return new Intl.DateTimeFormat(locale, {
        ...(show !== 'time' && { dateStyle: 'medium' }),
        ...((show === 'time' || show === 'dateTime') && { timeStyle: 'short' }),
      }).format(date);
    },
  },
  openUrl: {
    description: 'Opens a web address in a new tab. The app decides which domains are allowed.',
    returnType: 'void',
    args: { url: { kind: 'string', description: 'An https address.', required: true } },
    requiresUserActivation: true,
    // The renderer does it, because it knows the allowed domains.
    run: () => undefined,
  },
};

/** The value of a literal, a path or a function call. What cannot be computed is undefined. */
export function evaluate(input: unknown, env: Env, depth = 0): unknown {
  if (depth > MAX_DEPTH) return undefined;
  if (Array.isArray(input)) return input.map((item) => evaluate(item, env, depth + 1));
  if (!isObject(input)) return input;

  const path = own(input, '@path');
  if (typeof path === 'string') return getData(env.data, absolutePath(path, env.scope));

  const name = own(input, '@call');
  if (typeof name === 'string') {
    const given = own(input, 'args');
    const args = isObject(given)
      ? Object.fromEntries(
          Object.entries(given).map(([key, arg]) => [key, evaluate(arg, env, depth + 1)]),
        )
      : {};
    if (name === '@index') {
      return env.scope && env.scope.index + (asNumber(args['offset']) ?? 0);
    }
    const catalog = own(input, 'catalogId');
    if (catalog !== undefined && catalog !== env.catalogId) return undefined;
    const fn = Object.hasOwn(functions, name) ? functions[name] : undefined;
    if (!fn || fn.requiresUserActivation) return undefined;
    try {
      return fn.run(args, env);
    } catch {
      return undefined; // Such as a currency that does not exist.
    }
  }

  return Object.fromEntries(
    Object.entries(input)
      // Other names with one @ are reserved by the protocol, and two stand for one.
      .filter(([key]) => !/^@([^@]|$)/.test(key))
      .map(([key, item]) => [key.replace(/^@@/, '@'), evaluate(item, env, depth + 1)]),
  );
}

/** Runs the checks of a component. Returns the message of the first that fails. */
export function failedCheck(checks: unknown, env: Env): string | undefined {
  for (const check of Array.isArray(checks) ? checks.filter(isObject) : []) {
    const condition = check['condition'];
    const result = evaluate(condition, env);
    const given = typeof check['message'] === 'string' ? check['message'] : undefined;
    if (asBoolean(result)) continue;
    const own = isObject(result) ? (result as CheckResult).message : undefined;
    const isPath = isObject(condition) && '@path' in condition;
    return (isPath ? (own ?? given) : (given ?? own)) ?? '';
  }
  return undefined;
}
