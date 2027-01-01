import {
  isAllowedUrl,
  uniqueKeys,
  useMessages,
  useOfficina,
  a2uiText,
} from '@officina/ui/internal';
import { Skeleton } from '@officina/ui/skeleton';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Prop, Props } from './schema';

import { A2UI_CATALOG_ID } from './catalog';
import { absolutePath, getData, isObject, own, setData, type Scope } from './data';
import { asBoolean, asShownText, asText, evaluate, failedCheck, type Env } from './functions';
import {
  agentFunctionOf,
  definitionOf,
  endCall,
  failedCallMessage,
  type A2UICall,
  type A2UIFunctionErrorMessage,
  type A2UISurface,
  type A2UISurfaces,
} from './protocol';

/** What the user did. Send it to the agent as it is. */
export type A2UIActionMessage = {
  version: '1.0';
  action: {
    name: string;
    surfaceId: string;
    sourceComponentId: string;
    timestamp: string;
    /** What the user did, in words, if the agent gave them. */
    userMessage?: string;
    context: Record<string, unknown>;
  };
};
/** Asks the agent to run one of its functions. Send it to the agent as it is. */
export type A2UIFunctionCallMessage = {
  version: '1.0';
  callAgentFunction: {
    surfaceId: string;
    /** The agent copies it into its answer. */
    functionCallId: string;
    callFunction: { '@call': string; catalogId: string; args: Record<string, unknown> };
  };
};
/** For the metadata of your transport, when the agent asked for all data of the surface. */
export type A2UIMetadata = {
  a2uiRendererDataModel?: { version: '1.0'; surfaces: Record<string, unknown> };
};

export type A2UIRendererProps = {
  /** The surfaces to show, from `applyA2UIMessage`. */
  surfaces: A2UISurfaces;
  /** Called with a function that returns the new surfaces when the user changes a field. */
  onSurfacesChange: (update: (surfaces: A2UISurfaces) => A2UISurfaces) => void;
  /** Called when the user presses a button that is for the agent. */
  onAction: (message: A2UIActionMessage, metadata: A2UIMetadata) => void;
  /**
   * Called when the user presses a button that runs a function of the agent, and with an error when
   * the agent does not answer in time. Without it, such buttons are disabled.
   */
  onFunctionCall?: (
    message: A2UIFunctionCallMessage | A2UIFunctionErrorMessage,
    metadata: A2UIMetadata,
  ) => void;
  /**
   * How long a button waits for the agent, in milliseconds. Then it says that it did not work, and
   * a later answer is ignored. Default: 30000.
   */
  functionCallTimeout?: number;
  /** Shows only this surface. Default: all of them, below each other. */
  surfaceId?: string;
  /**
   * Domains that links may lead to, with their subdomains. Other links show as text. `'self'`
   * allows relative links. Default: none.
   */
  linkDomains?: readonly string[];
};

// A few components can refer to each other so that they make billions, or go around in circles.
const MAX_NODES = 2000;
const MAX_DEPTH = 50;
/** A longer timer would fire at once. */
const MAX_TIMEOUT = 2 ** 31 - 1;

/** The same button can be there once for each item of a list. */
const buttonKey = (componentId: string, scope: Scope) => `${scope?.path ?? ''}#${componentId}`;

type Context = {
  surface: A2UISurface;
  env: Omit<Env, 'scope'>;
  isAllowedUrl: (url: string) => boolean;
  change: (path: string, value: unknown) => void;
  act: (action: unknown, componentId: string, env: Env) => void;
  /** Whether the app sends calls to the agent. */
  canCallAgent: boolean;
};
const SurfaceContext = createContext<Context | null>(null);

/** The components a `children` value stands for, with the scope of each. */
function childrenOf(value: unknown, data: unknown, scope: Scope): { id: string; scope: Scope }[] {
  if (Array.isArray(value)) {
    return value.filter((id) => typeof id === 'string').map((id) => ({ id, scope }));
  }
  if (!isObject(value)) return [];
  const { componentId, path } = value;
  if (typeof componentId !== 'string' || typeof path !== 'string') return [];
  const from = absolutePath(path, scope);
  const items = getData(data, from);
  return Array.isArray(items)
    ? items.map((_, index) => ({ id: componentId, scope: { path: `${from}/${index}`, index } }))
    : [];
}

/** Whether the surface is small enough to draw. Stops counting as soon as it is not. */
function isDrawable(surface: A2UISurface): boolean {
  let nodes = 0;
  const visitProps = (given: Record<string, unknown>, props: Props, scope: Scope, depth: number) =>
    Object.entries(props).every(([name, prop]): boolean => {
      const value = own(given, name);
      if (prop.kind === 'child') return typeof value !== 'string' || visit(value, scope, depth);
      if (prop.kind === 'children') {
        return childrenOf(value, surface.data, scope).every((child) =>
          visit(child.id, child.scope, depth),
        );
      }
      if (prop.kind !== 'items' || !Array.isArray(value)) return true;
      return value.every((item) => {
        nodes += 1;
        return (
          nodes <= MAX_NODES && (!isObject(item) || visitProps(item, prop.fields, scope, depth))
        );
      });
    });
  const visit = (id: string, scope: Scope, depth: number): boolean => {
    nodes += 1;
    if (nodes > MAX_NODES || depth > MAX_DEPTH) return false;
    const component = Object.hasOwn(surface.components, id) ? surface.components[id] : undefined;
    const definition = component && definitionOf(component, surface);
    return !definition || visitProps(component, definition.props, scope, depth + 1);
  };
  return visit('root', undefined, 0);
}

function resolveProp(value: unknown, prop: Prop, id: string, env: Env, context: Context): unknown {
  switch (prop.kind) {
    case 'enum':
      return prop.values.includes(value as string) ? value : undefined;
    case 'items':
      return (Array.isArray(value) ? value.filter(isObject) : []).map((item) =>
        resolveProps(item, prop.fields, id, env, context),
      );
    case 'child':
      return typeof value === 'string' ? <Node key={value} id={value} scope={env.scope} /> : null;
    case 'children': {
      const shown = childrenOf(value, env.data, env.scope);
      // Without the position: a new component before a field must not take the focus from it.
      const keys = uniqueKeys(shown.map((child) => child.id));
      return shown.map((child, index) => <Node key={keys[index]} {...child} />);
    }
    case 'action':
      if (!context.canCallAgent && agentFunctionOf(value, env.catalogId)) return undefined;
      return isObject(value) ? () => context.act(value, id, env) : undefined;
    case 'input':
      return {
        value: evaluate(value, env),
        set: (next: unknown) => {
          const path = isObject(value) ? value['@path'] : undefined;
          if (typeof path === 'string') context.change(absolutePath(path, env.scope), next);
        },
      };
    case 'string':
      return asShownText(evaluate(value, env));
    case 'boolean':
      return asBoolean(evaluate(value, env));
    case 'number': {
      const number = evaluate(value, env);
      return typeof number === 'number' && Number.isFinite(number) ? number : undefined;
    }
    case 'value':
      return evaluate(value, env);
  }
}

function resolveProps(
  given: Record<string, unknown>,
  props: Props,
  id: string,
  env: Env,
  context: Context,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).map(([name, prop]) => [
      name,
      resolveProp(own(given, name), prop, id, env, context),
    ]),
  );
}

function Node({ id, scope }: { id: string; scope: Scope }): ReactNode {
  const context = useContext(SurfaceContext);
  const [visited, setVisited] = useState(false);
  if (!context) return null;
  const { surface } = context;

  const component = Object.hasOwn(surface.components, id) ? surface.components[id] : undefined;
  // It may still be on its way.
  if (!component) return <Skeleton className="oui:h-5 oui:w-full" />;
  const definition = definitionOf(component, surface);
  if (!definition) return null;

  const env: Env = { ...context.env, scope };
  const isInput = Object.values(definition.props).some((prop) => prop.kind === 'input');
  const error = definition.checkable ? failedCheck(component['@checks'], env) : undefined;
  const a11y = component['@accessibility'];
  const names = isObject(a11y) ? a11y : {};
  const label = asText(evaluate(names['label'], env)) || undefined;
  const call = surface.calls?.[buttonKey(id, scope)];
  const { Component } = definition;

  const content = (
    <Component
      props={resolveProps(component, definition.props, id, env, context) as never}
      field={{
        error: isInput && !visited ? undefined : error,
        label,
        isAllowedUrl: context.isAllowedUrl,
        isWaiting: call !== undefined && !call.failed,
        failure: call?.failed && env.text.callFailed,
      }}
    />
  );
  const live = names['live'];
  const isLive = live === 'polite' || live === 'assertive';
  if (!isInput && !isLive) return content;
  return (
    <div
      className="oui:min-w-0"
      {...(isLive && { 'aria-live': live })}
      // An empty form should not greet the user with errors.
      {...(isInput && { onBlur: () => setVisited(true) })}
    >
      {content}
    </div>
  );
}

type SurfaceProps = Omit<A2UIRendererProps, 'surfaces' | 'surfaceId'> & { surface: A2UISurface };

function Surface({
  surface,
  onSurfacesChange,
  onAction,
  onFunctionCall,
  functionCallTimeout = 30_000,
  linkDomains,
}: SurfaceProps) {
  const text = useMessages('a2ui', a2uiText);
  const { locale } = useOfficina();
  const timeout = Math.min(functionCallTimeout, MAX_TIMEOUT);
  const { calls } = surface;
  useEffect(() => {
    const timers = Object.values(calls ?? {})
      .filter((call) => !call.failed)
      .map(({ functionCallId, until }) =>
        setTimeout(
          () => {
            onSurfacesChange((surfaces) => endCall(surfaces, functionCallId, true));
            // Without the data of the surface, because no click sends this.
            onFunctionCall?.(failedCallMessage(functionCallId, 'No answer came in time.'), {});
          },
          // The clock may have changed since.
          Math.min(until - Date.now(), timeout),
        ),
      );
    return () => timers.forEach(clearTimeout);
  }, [calls, timeout, onSurfacesChange, onFunctionCall]);

  const canDraw = useMemo(() => isDrawable(surface), [surface]);
  if (!canDraw) {
    return <p className="oui:text-sm oui:text-[var(--color-fg-muted)]">{text.tooLarge}</p>;
  }

  const isAllowed = (url: string) => isAllowedUrl(url, linkDomains);
  const change = (update: (current: A2UISurface) => A2UISurface) =>
    onSurfacesChange((surfaces) => {
      const current = Object.hasOwn(surfaces, surface.id) ? surfaces[surface.id] : undefined;
      return current ? { ...surfaces, [surface.id]: update(current) } : surfaces;
    });
  const metadata: A2UIMetadata = surface.sendDataModel
    ? { a2uiRendererDataModel: { version: '1.0', surfaces: { [surface.id]: surface.data } } }
    : {};
  const act: Context['act'] = (action, componentId, env) => {
    const { event, functionCall } = isObject(action) ? action : {};
    const agentFunction = agentFunctionOf(action, env.catalogId);
    if (agentFunction && isObject(functionCall)) {
      const args = evaluate(functionCall['args'], env);
      const functionCallId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      const call: A2UICall = { functionCallId, componentId, until: Date.now() + timeout };
      change((current) => ({
        ...current,
        calls: { ...current.calls, [buttonKey(componentId, env.scope)]: call },
      }));
      onFunctionCall?.(
        {
          version: '1.0',
          callAgentFunction: {
            surfaceId: surface.id,
            functionCallId,
            callFunction: {
              '@call': agentFunction,
              catalogId: A2UI_CATALOG_ID,
              args: isObject(args) ? args : {},
            },
          },
        },
        metadata,
      );
      return;
    }
    if (isObject(functionCall)) {
      const args = evaluate(functionCall['args'], env);
      const url = isObject(args) ? asText(args['url']) : '';
      if (functionCall['@call'] === 'openUrl' && isAllowed(url)) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    if (!isObject(event) || typeof event['name'] !== 'string') return;
    const context = evaluate(event['context'], env);
    const userMessage = asText(evaluate(event['userMessage'], env));
    onAction(
      {
        version: '1.0',
        action: {
          name: event['name'],
          surfaceId: surface.id,
          sourceComponentId: componentId,
          timestamp: new Date().toISOString(),
          ...(userMessage && { userMessage }),
          context: isObject(context) ? context : {},
        },
      },
      metadata,
    );
  };

  return (
    <SurfaceContext.Provider
      value={{
        surface,
        env: { data: surface.data, catalogId: surface.catalogId, locale, text },
        isAllowedUrl: isAllowed,
        act,
        canCallAgent: onFunctionCall !== undefined,
        change: (path, value) =>
          change((current) => ({
            ...current,
            data: setData(current.data, path, value, { keepsItems: true }),
          })),
      }}
    >
      <Node id="root" scope={undefined} />
    </SurfaceContext.Provider>
  );
}

/**
 * Shows screens that an agent describes as data, with the A2UI protocol. The agent picks from a
 * fixed catalog of components and can run no code: everything it sends is checked before it is used.
 */
export function A2UIRenderer({ surfaces, surfaceId, ...props }: A2UIRendererProps) {
  const shown = Object.values(surfaces).filter(
    (surface) => surfaceId === undefined || surface.id === surfaceId,
  );
  return (
    <div className="officina-ui oui:flex oui:flex-col oui:gap-6">
      {shown.map((surface) => (
        <Surface key={surface.id} surface={surface} {...props} />
      ))}
    </div>
  );
}
