import { a2uiText } from '@officina/ui/internal';

import { A2UI_CATALOG_ID } from './catalog';
import { isObject } from './data';
import { evaluate, functions, MAX_DEPTH, type Env } from './functions';
import {
  checkProps,
  failedCallMessage,
  open,
  responseOf,
  waitingCall,
  type A2UIFunctionErrorMessage,
  type A2UISurfaces,
} from './protocol';

/** The result of a function that the agent called, or why it did not run. */
export type A2UIFunctionResponseMessage = {
  version: '1.0';
  rendererFunctionResponse: { functionCallId: string } & (
    | { value: unknown }
    | { error: { code: string; message: string } }
  );
};

export type A2UIAnswerOptions = {
  /** Language for numbers and dates, such as `de-DE`. Default: the one of the browser. */
  locale?: string;
};

type Result = { value: unknown } | { error: { code: string; message: string } };

const fail = (code: string, message: string): Result => ({ error: { code, message } });
const invalid = (message: string) => fail('INVALID_FUNCTION_CALL', message);

/** A function that the agent may call, or the reason why it may not. */
function callable(name: unknown, catalogId: unknown) {
  if (catalogId !== A2UI_CATALOG_ID) return `Expected the catalogId ${A2UI_CATALOG_ID}.`;
  const key = typeof name === 'string' ? name : '';
  const fn = Object.hasOwn(functions, key) ? functions[key] : undefined;
  if (!fn) return `There is no function "${key}".`;
  return fn.allowedCallers !== 'rendererOrAgent' || fn.requiresUserActivation
    ? `The agent cannot call "${key}".`
    : fn;
}

/** Looks for what an argument must not hold, before anything runs. */
function problemIn(
  value: unknown,
  surface: { catalogId?: string } | undefined,
  depth = 0,
): Result | undefined {
  if (depth > MAX_DEPTH) return fail('EXECUTION_ERROR', 'The arguments are nested too deeply.');
  if (isObject(value)) {
    // The user may have entered something without sending it yet.
    if (surface && typeof value['@path'] === 'string') {
      return invalid('The agent cannot read the data of a surface. Send values, not paths.');
    }
    const name = value['@call'];
    if (name === '@index') return fail('EXECUTION_ERROR', '@index works only in a template.');
    if (name !== undefined) {
      const fn = callable(name, value['catalogId'] ?? surface?.catalogId);
      if (typeof fn === 'string') return invalid(fn);
    }
  } else if (!Array.isArray(value)) return undefined;
  for (const item of Object.values(value)) {
    const problem = problemIn(item, surface, depth + 1);
    if (problem) return problem;
  }
  return undefined;
}

function run(surfaces: A2UISurfaces, body: Record<string, unknown>, locale?: string): Result {
  const { surfaceId, callFunction: call } = body;
  if (!isObject(call)) return invalid('"callFunction" is missing.');
  const fn = callable(call['@call'], call['catalogId']);
  if (typeof fn === 'string') return invalid(fn);
  const surface =
    typeof surfaceId === 'string' && Object.hasOwn(surfaces, surfaceId)
      ? surfaces[surfaceId]
      : undefined;
  if (surfaceId !== undefined && !surface) {
    return invalid('There is no surface with this surfaceId.');
  }

  const args = call['args'] ?? {};
  if (!isObject(args)) return invalid('Expected "args" to be an object.');
  const problem = problemIn(args, surface);
  if (problem) return problem;

  const env: Env = {
    data: {},
    scope: undefined,
    catalogId: A2UI_CATALOG_ID,
    locale,
    text: a2uiText,
  };
  const resolved = evaluate(args, env);
  const values = isObject(resolved) ? resolved : {};
  // First what the agent wrote, then what the functions in it returned.
  for (const given of [args, values]) {
    const reasons: string[] = [];
    checkProps(given, fn.args, '/args', (_, reason, path) => reasons.push(`${path}: ${reason}`));
    if (reasons.length > 0) return invalid(reasons.join(' '));
  }
  try {
    const value = fn.run(values, env);
    // The functions write nothing for a value that they cannot read.
    if (value !== undefined && value !== '') return { value };
  } catch {
    // Such as a currency that does not exist.
  }
  return fail('EXECUTION_ERROR', 'The function cannot use these arguments.');
}

/**
 * Runs a function of the catalog for the agent, and returns the message with the result. Call it
 * for each message, before `applyA2UIMessage`, and send what it returns to the agent. Most messages
 * need no answer: then it returns undefined. It changes nothing and never returns data of a surface.
 *
 * When the agent says that one of its own functions failed, it returns the error that the protocol
 * asks for.
 */
export function answerA2UIMessage(
  surfaces: A2UISurfaces,
  message: unknown,
  { locale }: A2UIAnswerOptions = {},
): A2UIFunctionResponseMessage | A2UIFunctionErrorMessage | undefined {
  const { kind, body = {} } = open(message) ?? {};
  const functionCallId = body['functionCallId'];
  if (typeof functionCallId !== 'string') return undefined;
  if (kind === 'callRendererFunction') {
    return {
      version: '1.0',
      rendererFunctionResponse: { functionCallId, ...run(surfaces, body, locale) },
    };
  }
  const hasFailed = kind === 'agentFunctionResponse' && responseOf(body) === 'error';
  return hasFailed && waitingCall(surfaces, functionCallId)
    ? failedCallMessage(functionCallId, 'The function of the agent failed.')
    : undefined;
}
