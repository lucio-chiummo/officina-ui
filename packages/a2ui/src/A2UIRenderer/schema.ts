import type { ReactNode } from 'react';

type Kinds = {
  /** Text, a path or a function call. */
  string: string;
  number: number | undefined;
  boolean: boolean;
  /** Any JSON. */
  value: unknown;
  /** The id of one component. */
  child: ReactNode;
  /** Ids of components, or a template for each item of a list. */
  children: ReactNode;
  action: (() => void) | undefined;
  /** A value the user can change. */
  input: { value: unknown; set: (value: unknown) => void };
};
type Base = { description: string; required?: boolean };

/** One property of a component or function. Both the catalog and the renderer's checks use it. */
export type Prop =
  | (Base & { kind: keyof Kinds; of?: 'string' | 'number' | 'boolean' })
  | (Base & { kind: 'enum'; values: readonly string[] })
  | (Base & { kind: 'items'; fields: Props });
export type Props = { readonly [name: string]: Prop };

/** What a component gets for its properties. Nothing is guaranteed to be there. */
export type Resolved<P extends Props> = {
  [K in keyof P]: P[K] extends { kind: 'enum'; values: readonly (infer V)[] }
    ? V | undefined
    : P[K] extends { kind: 'items'; fields: infer F extends Props }
      ? Resolved<F>[]
      : P[K] extends { kind: infer T extends keyof Kinds }
        ? Kinds[T]
        : never;
};

const REFS: Record<Exclude<keyof Kinds, 'input'>, string> = {
  string: 'DynamicString',
  number: 'DynamicNumber',
  boolean: 'DynamicBoolean',
  value: 'DynamicValue',
  child: 'ComponentId',
  children: 'ChildList',
  action: 'Action',
};

/** The JSON Schema of a property, for the catalog. */
export function propSchema(prop: Prop): Record<string, unknown> {
  const { description } = prop;
  if (prop.kind === 'enum') return { type: 'string', enum: prop.values, description };
  if (prop.kind === 'items') {
    return {
      type: 'array',
      description,
      items: { type: 'object', ...propsSchema(prop.fields), additionalProperties: false },
    };
  }
  const ref = prop.kind === 'input' ? REFS[prop.of ?? 'string'] : REFS[prop.kind];
  return { $ref: `common_types.json#/$defs/${ref}`, description };
}

export function propsSchema(props: Props) {
  return {
    properties: Object.fromEntries(
      Object.entries(props).map(([name, prop]) => [name, propSchema(prop)]),
    ),
    required: Object.keys(props).filter((name) => props[name]?.required),
  };
}
