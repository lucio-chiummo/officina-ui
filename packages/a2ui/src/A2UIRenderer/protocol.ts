import type { Prop, Props } from './schema';

import { A2UI_CATALOG_ID, components, type Definition } from './catalog';
import { absolutePath, isObject, own, setData } from './data';
import { functions } from './functions';

/** A component as the agent describes it. */
export type A2UIComponent = { id: string; component: string; [property: string]: unknown };

/** A function of the agent that a button called. */
export type A2UICall = {
  functionCallId: string;
  /** The button. */
  componentId: string;
  /** When the button stops waiting, in milliseconds since 1970. */
  until: number;
  /** The agent said so, or did not answer in time. Shows until the user presses the button again. */
  failed?: true;
};

export type A2UISurface = {
  id: string;
  catalogId?: string;
  /** Whether the agent wants all data of the surface with every action. */
  sendDataModel: boolean;
  components: Record<string, A2UIComponent>;
  /** What the agent sent, with the changes of the user. */
  data: unknown;
  /** Calls of buttons that wait for the agent or failed, by button. At most one for each. */
  calls?: Record<string, A2UICall>;
};
/** Everything agents are showing, by surface id. Plain data, so you can store it. */
export type A2UISurfaces = Record<string, A2UISurface>;

/** What is wrong with a message. Send it to the agent as it is, so that it can correct itself. */
export type A2UIErrorMessage = {
  version: '1.0';
  error: { code: string; message: string; surfaceId: string; path?: string };
};

/** Says that a function of the agent failed or did not answer. Send it to the agent as it is. */
export type A2UIFunctionErrorMessage = {
  version: '1.0';
  error: { code: string; message: string; functionCallId: string };
};

const KINDS = [
  'createSurface',
  'updateComponents',
  'updateDataModel',
  'deleteSurface',
  'callRendererFunction',
  'agentFunctionResponse',
];
const ID = /^[\p{XID_Start}_]\p{XID_Continue}*$/u;

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** No path means all data. Anything but text must not mean that by accident. */
const isPath = (path: unknown) => path === undefined || typeof path === 'string';

/** The kind of a message and its content, if it is for this version of the protocol. */
export function open(
  message: unknown,
): { kind: string; body: Record<string, unknown> } | undefined {
  if (!isObject(message) || !/^1\.\d/.test(text(message['version']))) return undefined;
  const kinds = KINDS.filter((kind) => isObject(own(message, kind)));
  const [kind] = kinds;
  return kind && kinds.length === 1
    ? { kind, body: message[kind] as Record<string, unknown> }
    : undefined;
}

/** Whether an answer of the agent has a value or an error. Undefined if it is neither or both. */
export function responseOf(body: Record<string, unknown>): 'value' | 'error' | undefined {
  const error = own(body, 'error');
  if (Object.hasOwn(body, 'value')) return error === undefined ? 'value' : undefined;
  return isObject(error) &&
    typeof error['code'] === 'string' &&
    typeof error['message'] === 'string'
    ? 'error'
    : undefined;
}

/** The surface and the button that wait for an answer with this id. */
export function waitingCall(surfaces: A2UISurfaces, functionCallId: unknown) {
  for (const surface of Object.values(surfaces)) {
    for (const [button, call] of Object.entries(surface.calls ?? {})) {
      if (call.functionCallId === functionCallId && !call.failed) return { surface, button, call };
    }
  }
  return undefined;
}

/** Ends the call that has this id. Changes nothing if no button waits for it. */
export function endCall(surfaces: A2UISurfaces, functionCallId: unknown, failed: boolean) {
  const waiting = waitingCall(surfaces, functionCallId);
  if (!waiting) return surfaces;
  const { surface, button, call } = waiting;
  const { [button]: _, ...others } = surface.calls ?? {};
  const calls = failed ? { ...others, [button]: { ...call, failed } } : others;
  return { ...surfaces, [surface.id]: { ...surface, calls } };
}

export const failedCallMessage = (
  functionCallId: string,
  message: string,
): A2UIFunctionErrorMessage => ({
  version: '1.0',
  error: { code: 'EXPRESSION_ERROR', message, functionCallId },
});

function withComponents(surface: A2UISurface, value: unknown): A2UISurface {
  const added = list(value).filter(
    (one): one is A2UIComponent =>
      isObject(one) && typeof one['id'] === 'string' && typeof one['component'] === 'string',
  );
  // A new button does not say that the old one failed.
  const calls = Object.entries(surface.calls ?? {}).filter(
    ([, call]) => !call.failed || !added.some(({ id }) => id === call.componentId),
  );
  return {
    ...surface,
    components: Object.fromEntries([
      ...Object.entries(surface.components),
      ...added.map((one) => [one.id, one] as const),
    ]),
    ...(surface.calls && { calls: Object.fromEntries(calls) }),
  };
}

/**
 * Applies a message of an agent. Returns new surfaces and leaves the old ones alone, so it fits
 * `setSurfaces((surfaces) => applyA2UIMessage(surfaces, message))`. A message that cannot be applied
 * changes nothing: `checkA2UIMessage` says why. Nor does a call of the agent: `answerA2UIMessage`
 * runs it.
 */
export function applyA2UIMessage(surfaces: A2UISurfaces, message: unknown): A2UISurfaces {
  const opened = open(message);
  if (!opened) return surfaces;
  const { kind, body } = opened;
  if (kind === 'callRendererFunction') return surfaces;
  if (kind === 'agentFunctionResponse') {
    const response = responseOf(body);
    return response ? endCall(surfaces, body['functionCallId'], response === 'error') : surfaces;
  }
  const id = text(body['surfaceId']);
  const surface = Object.hasOwn(surfaces, id) ? surfaces[id] : undefined;

  if (kind === 'createSurface') {
    if (!id || surface) return surfaces;
    const created: A2UISurface = {
      id,
      ...(typeof body['catalogId'] === 'string' && { catalogId: body['catalogId'] }),
      sendDataModel: body['sendDataModel'] === true,
      components: {},
      data: body['dataModel'] ?? {},
    };
    return { ...surfaces, [id]: withComponents(created, body['components']) };
  }
  if (!surface) return surfaces;
  if (kind === 'deleteSurface') {
    return Object.fromEntries(Object.entries(surfaces).filter(([key]) => key !== id));
  }
  if (kind === 'updateComponents') {
    return { ...surfaces, [id]: withComponents(surface, body['components']) };
  }
  if (!('value' in body) || !isPath(body['path'])) return surfaces;
  const path = absolutePath(text(body['path']), undefined);
  return { ...surfaces, [id]: { ...surface, data: setData(surface.data, path, body['value']) } };
}

type Report = (code: string, message: string, path: string) => void;

/** The renderer computes nothing that is nested deeper. */
const MAX_CALLS = 50;

function checkDynamic(value: unknown, type: string, path: string, report: Report) {
  if (isObject(value)) {
    if (typeof value['@path'] === 'string') return;
    const name = value['@call'];
    if (typeof name === 'string') {
      if (name === '@index') return;
      const fn = Object.hasOwn(functions, name) ? functions[name] : undefined;
      if (!fn) {
        const reason = `There is no function "${name}". Only the action of a button can call yours.`;
        return report('VALIDATION_FAILED', reason, path);
      }
      if (path.split('/args').length > MAX_CALLS) {
        return report('VALIDATION_FAILED', `Use at most ${MAX_CALLS} calls in each other.`, path);
      }
      checkProps(isObject(value['args']) ? value['args'] : {}, fn.args, `${path}/args`, report);
      return;
    }
  }
  const actual = Array.isArray(value) ? 'list' : value === null ? 'null' : typeof value;
  if (type !== 'value' && actual !== type) {
    report('VALIDATION_FAILED', `Expected a ${type}, a path or a function call.`, path);
  }
}

/**
 * The name of the agent's function that an action calls, if it calls one. Functions that the
 * renderer has run here, and a name with an @ is never for the agent.
 */
export function agentFunctionOf(action: unknown, catalogId: string | undefined) {
  const call = isObject(action) ? own(action, 'functionCall') : undefined;
  if (!isObject(call) || (call['catalogId'] ?? catalogId) !== A2UI_CATALOG_ID) return undefined;
  const name = text(call['@call']);
  return name && !name.startsWith('@') && !Object.hasOwn(functions, name) ? name : undefined;
}

function checkAction(value: unknown, path: string, report: Report) {
  const event = isObject(value) ? value['event'] : undefined;
  const call = isObject(value) ? value['functionCall'] : undefined;
  if (isObject(event) && typeof event['name'] === 'string') return;
  if (agentFunctionOf(value, A2UI_CATALOG_ID)) {
    const args = isObject(call) ? (call['args'] ?? {}) : {};
    if (!isObject(args)) {
      return report('VALIDATION_FAILED', 'Expected an object.', `${path}/functionCall/args`);
    }
    for (const [name, arg] of Object.entries(args)) {
      checkDynamic(arg, 'value', `${path}/functionCall/args/${name}`, report);
    }
    return;
  }
  if (isObject(call) && typeof call['@call'] === 'string') {
    return checkDynamic(call, 'value', `${path}/functionCall`, report);
  }
  report('VALIDATION_FAILED', 'Expected an event with a name, or a functionCall.', path);
}

function checkProp(value: unknown, prop: Prop, path: string, report: Report): void {
  const fail = (message: string) => report('VALIDATION_FAILED', message, path);
  switch (prop.kind) {
    case 'enum':
      if (!prop.values.includes(text(value))) fail(`Expected one of: ${prop.values.join(', ')}.`);
      return;
    case 'items':
      if (!Array.isArray(value)) return fail('Expected a list.');
      value.forEach((item, index) =>
        checkProps(isObject(item) ? item : {}, prop.fields, `${path}/${index}`, report),
      );
      return;
    case 'child':
      if (typeof value !== 'string') fail('Expected the id of a component.');
      return;
    case 'children': {
      const isTemplate =
        isObject(value) &&
        typeof value['componentId'] === 'string' &&
        typeof value['path'] === 'string';
      const isList = Array.isArray(value) && value.every((id) => typeof id === 'string');
      if (!isList && !isTemplate) fail('Expected ids of components, or a componentId and a path.');
      return;
    }
    case 'action':
      return checkAction(value, path, report);
    case 'input':
      if (!isObject(value) || typeof value['@path'] !== 'string') {
        fail('Expected a path, such as {"@path": "/name"}: what the user enters is stored there.');
      }
      return;
    default:
      checkDynamic(value, prop.kind, path, report);
  }
}

export function checkProps(
  given: Record<string, unknown>,
  props: Props,
  path: string,
  report: Report,
) {
  for (const [name, prop] of Object.entries(props)) {
    const value = own(given, name);
    if (value !== undefined) checkProp(value, prop, `${path}/${name}`, report);
    else if (prop.required) report('VALIDATION_FAILED', `"${name}" is missing.`, path);
  }
  for (const name of Object.keys(given)) {
    if (!Object.hasOwn(props, name) && !name.startsWith('@')) {
      const names = Object.keys(props).join(', ');
      report('VALIDATION_FAILED', `There is no "${name}". There is: ${names}.`, path);
    }
  }
}

/** The definition of a component, if it is from this catalog. */
export function definitionOf(
  component: A2UIComponent,
  surface: Pick<A2UISurface, 'catalogId'>,
): Definition | undefined {
  if ((component['@catalogId'] ?? surface.catalogId) !== A2UI_CATALOG_ID) return undefined;
  return Object.hasOwn(components, component.component)
    ? components[component.component]
    : undefined;
}

/** The ids of the components that a component names itself. Templates end where their data does. */
function childIds(component: Record<string, unknown>, props: Props): string[] {
  return Object.entries(props).flatMap(([name, prop]) => {
    const value = own(component, name);
    if (prop.kind === 'child') return typeof value === 'string' ? [value] : [];
    if (prop.kind === 'children') return list(value).filter((id) => typeof id === 'string');
    if (prop.kind !== 'items') return [];
    return list(value)
      .filter(isObject)
      .flatMap((item) => childIds(item, prop.fields));
  });
}

/** The first component that is in itself, maybe through others. */
function findCircle(surface: A2UISurface): string | undefined {
  const done = new Set<string>();
  const open = new Set<string>();
  // A list instead of calls of itself, because an agent decides how deep this goes.
  const rest = Object.keys(surface.components).map((id) => ({ id, leaves: false }));
  for (let next = rest.pop(); next; next = rest.pop()) {
    const { id, leaves } = next;
    if (leaves) {
      open.delete(id);
      done.add(id);
    } else if (open.has(id)) {
      return id;
    } else if (!done.has(id)) {
      const component = Object.hasOwn(surface.components, id) ? surface.components[id] : undefined;
      const definition = component && definitionOf(component, surface);
      if (!definition) continue;
      open.add(id);
      rest.push({ id, leaves: true });
      for (const child of childIds(component, definition.props)) {
        rest.push({ id: child, leaves: false });
      }
    }
  }
  return undefined;
}

/**
 * Says what is wrong with a message, before it is applied. Use it while you develop an agent, or
 * send the result back so that the agent can correct itself. An empty list means that all is well.
 * What is wrong with a call of the agent is in the answer of `answerA2UIMessage`.
 */
export function checkA2UIMessage(surfaces: A2UISurfaces, message: unknown): A2UIErrorMessage[] {
  const errors: A2UIErrorMessage[] = [];
  const opened = open(message);
  const id = text(opened?.body['surfaceId']);
  const report = (code: string, reason: string, path?: string) =>
    errors.push({
      version: '1.0',
      error: { code, message: reason, surfaceId: id, ...(path !== undefined && { path }) },
    });

  if (!opened) {
    report('VALIDATION_FAILED', `Expected version "1.0" and one of: ${KINDS.join(', ')}.`);
    return errors;
  }
  const { kind, body } = opened;
  if (kind === 'callRendererFunction' || kind === 'agentFunctionResponse') {
    const callId = body['functionCallId'];
    if (typeof callId !== 'string') {
      report('VALIDATION_FAILED', '"functionCallId" is missing.', '/functionCallId');
    } else if (kind === 'agentFunctionResponse') {
      if (!responseOf(body)) {
        report('VALIDATION_FAILED', 'Expected a value, or an error with code and message.', '');
      } else if (!waitingCall(surfaces, callId)) {
        report('INTEGRITY_ERROR', `No call waits for the answer "${callId}".`);
      }
    }
    return errors;
  }
  if (!id) {
    report('VALIDATION_FAILED', '"surfaceId" is missing.');
    return errors;
  }
  const surface = Object.hasOwn(surfaces, id) ? surfaces[id] : undefined;
  if (kind === 'deleteSurface') return errors;
  if (kind === 'createSurface' ? surface : !surface) {
    report(
      'INTEGRITY_ERROR',
      surface ? `Surface "${id}" exists already.` : `There is no surface "${id}".`,
    );
    return errors;
  }
  if (kind === 'updateDataModel') {
    if (!('value' in body)) report('VALIDATION_FAILED', '"value" is missing. Use null to delete.');
    if (!isPath(body['path'])) report('VALIDATION_FAILED', 'Expected text.', '/path');
    return errors;
  }

  const given = body['components'];
  if (!Array.isArray(given) && (kind === 'updateComponents' || given !== undefined)) {
    report('VALIDATION_FAILED', 'Expected a list.', '/components');
    return errors;
  }
  const catalogId = kind === 'createSurface' ? body['catalogId'] : surface?.catalogId;
  list(body['components']).forEach((component, index) => {
    const path = `/components/${index}`;
    if (!isObject(component)) return report('VALIDATION_FAILED', 'Expected an object.', path);
    const { id: componentId, component: name, ...given } = component;
    if (!ID.test(text(componentId))) {
      report('VALIDATION_FAILED', 'Expected an id of letters, digits and _.', `${path}/id`);
    }
    const catalog = given['@catalogId'] ?? catalogId;
    if (catalog !== A2UI_CATALOG_ID) {
      return report('CATALOG_NOT_FOUND', `Expected the catalog ${A2UI_CATALOG_ID}.`, path);
    }
    const definition = Object.hasOwn(components, text(name)) ? components[text(name)] : undefined;
    if (!definition) {
      const names = Object.keys(components).join(', ');
      return report(
        'VALIDATION_FAILED',
        `There is no component "${text(name)}". There is: ${names}.`,
        `${path}/component`,
      );
    }
    checkProps(given, definition.props, path, report);
  });
  const changed = applyA2UIMessage(surfaces, message)[id];
  const circle = changed && findCircle(changed);
  if (circle !== undefined) {
    report('VALIDATION_FAILED', `Component "${circle}" is in itself.`, '/components');
  }
  return errors;
}
