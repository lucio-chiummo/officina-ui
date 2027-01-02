import type {
  ImportDeclaration,
  JSXAttribute,
  JSXElement,
  JSXOpeningElement,
  Node,
  SourceLocation,
} from '@babel/types';

import { parse } from '@babel/parser';

import type { AgentData, Component } from './data.js';

import { closest } from './search.js';

export type Issue = {
  severity: 'error' | 'warning' | 'suggestion';
  message: string;
  line?: number;
  column?: number;
};

/** Files besides code that the packages export. */
const ASSETS = new Set(['@officina/ui/styles.css', '@officina/ui/tokens.css']);

/** Props React handles itself, valid on every component. */
const REACT_PROPS = new Set(['key', 'ref', 'children']);

const at = (loc: SourceLocation | null | undefined) =>
  loc ? { line: loc.start.line, column: loc.start.column + 1 } : {};

type Literals = { values: Set<string>; kind: 'string' | 'number' };

/** The allowed values of a prop typed as a union of string or number literals, else undefined. */
function literalValues(type: string): Literals | undefined {
  const parts = type.split('|').map((part) => part.trim());
  const values = new Set<string>();
  let kind: Literals['kind'] | undefined;
  for (const part of parts) {
    if (part === 'null' || part === 'undefined') continue;
    const string = part.match(/^"([^"]*)"$/);
    const partKind = string ? 'string' : /^-?\d+(\.\d+)?$/.test(part) ? 'number' : undefined;
    if (!partKind || (kind && kind !== partKind)) return undefined;
    kind = partKind;
    values.add(string ? string[1] : part);
  }
  return kind ? { values, kind } : undefined;
}

/** Every value a module exports, where the agent data knows the module. */
function exportedBy(data: AgentData, specifier: string): Set<string> | undefined {
  const list = data.exports[specifier];
  return list ? new Set([...list.values, ...list.types]) : undefined;
}

/** Modules that export `name`, smallest first. */
function modulesWith(data: AgentData, name: string): string[] {
  return Object.entries(data.exports)
    .filter(([, list]) => list.values.includes(name) || list.types.includes(name))
    .sort(([a, x], [b, y]) =>
      a === '@officina/ui' ? 1 : b === '@officina/ui' ? -1 : x.values.length - y.values.length,
    )
    .map(([specifier]) => specifier);
}

function walk(node: unknown, visit: (node: Node) => void): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  const candidate = node as { type?: unknown };
  if (typeof candidate.type === 'string') visit(node as Node);
  for (const [key, value] of Object.entries(node)) {
    if (key === 'loc' || key === 'start' || key === 'end' || key === 'extra') continue;
    if (key === 'leadingComments' || key === 'trailingComments' || key === 'innerComments')
      continue;
    walk(value, visit);
  }
}

function checkImport(data: AgentData, node: ImportDeclaration, issues: Issue[]): void {
  const specifier = node.source.value;
  if (ASSETS.has(specifier)) return;
  const exported = exportedBy(data, specifier);
  const where = at(node.source.loc);

  if (!exported) {
    const names = node.specifiers
      .filter((s) => s.type === 'ImportSpecifier')
      .map((s) => (s.imported.type === 'Identifier' ? s.imported.name : s.imported.value));
    const suggestions = [...new Set(names.flatMap((name) => modulesWith(data, name).slice(0, 1)))];
    issues.push({
      severity: 'error',
      message:
        `"${specifier}" is not an Officina module.` +
        (suggestions.length > 0
          ? ` Import from ${suggestions.map((s) => `"${s}"`).join(' and ')} instead.`
          : ` Modules: "@officina/ui", "@officina/ui/<component>" such as "@officina/ui/button", "@officina/a2ui", "@officina/ai", "@officina/charts", "@officina/data-grid", "@officina/editor", "@officina/media", "@officina/scheduler".`),
      ...where,
    });
    return;
  }

  for (const s of node.specifiers) {
    if (s.type === 'ImportDefaultSpecifier') {
      issues.push({
        severity: 'error',
        message: `"${specifier}" has no default export. Use a named import, such as import { ${s.local.name} } from '${specifier}'.`,
        ...at(s.loc),
      });
      continue;
    }
    if (s.type !== 'ImportSpecifier') continue;
    const name = s.imported.type === 'Identifier' ? s.imported.name : s.imported.value;
    if (exported.has(name)) {
      const component = data.components[name];
      if (component?.status === 'experimental') {
        issues.push({
          severity: 'warning',
          message: `${name} is experimental: it may change or be removed in a minor version. Keep it only if no stable component fits.`,
          ...at(s.loc),
        });
      }
      if (specifier === '@officina/ui' && component && component.import !== specifier) {
        issues.push({
          severity: 'suggestion',
          message: `Import ${name} from "${component.import}" to load only that component.`,
          ...at(s.loc),
        });
      }
      continue;
    }
    const elsewhere = modulesWith(data, name);
    const typo = closest(name, exported);
    issues.push({
      severity: 'error',
      message:
        `"${specifier}" does not export ${name}.` +
        (elsewhere.length > 0
          ? ` Import it from "${elsewhere[0]}".`
          : typo
            ? ` Did you mean ${typo}?`
            : ' Use search_components to find the right component.'),
      ...at(s.loc),
    });
  }
}

function checkElement(
  component: Component,
  opening: JSXOpeningElement,
  element: JSXElement,
  inherited: Set<string>,
  issues: Issue[],
): void {
  const props = new Map(component.props.map((prop) => [prop.name, prop]));
  const given = new Set<string>();
  let spread = false;

  for (const attribute of opening.attributes) {
    if (attribute.type === 'JSXSpreadAttribute') {
      spread = true;
      continue;
    }
    if (attribute.name.type === 'JSXNamespacedName') continue;
    const name = attribute.name.name;
    given.add(name);
    const prop = props.get(name);
    if (!prop) {
      const passes =
        REACT_PROPS.has(name) ||
        (component.otherProps?.includes(name) ?? false) ||
        (component.forwardsInherited &&
          (inherited.has(name) || name.startsWith('aria-') || name.startsWith('data-')));
      if (!passes) {
        const typo = closest(name, props.keys());
        issues.push({
          severity: 'error',
          message:
            `${component.name} has no prop "${name}".` +
            (typo ? ` Did you mean "${typo}"?` : '') +
            (props.size > 0
              ? ` Its props: ${[...props.keys()].join(', ')}.`
              : ' It has no props of its own.'),
          ...at(attribute.loc),
        });
      }
      continue;
    }
    checkValue(component, prop.name, prop.type, attribute, issues);
  }

  if (spread) return;
  const hasChildren = element.children.some(
    (child) => child.type !== 'JSXText' || child.value.trim() !== '',
  );
  const present = (name: string) => given.has(name) || (name === 'children' && hasChildren);
  if (component.variants) {
    // Props typed as a union: the required props of one alternative are enough.
    if (component.variants.some((v) => v.required.every(present))) return;
    const options = component.variants
      .map((v) => v.required.filter((name) => !present(name)))
      .map((missing) => missing.map((name) => `"${name}"`).join(', '));
    issues.push({
      severity: 'error',
      message: `${component.name} needs either ${options.join(', or ')}.`,
      ...at(opening.loc),
    });
    return;
  }
  for (const prop of component.props) {
    if (!prop.required || present(prop.name)) continue;
    issues.push({
      severity: 'error',
      message: `${component.name} needs the prop "${prop.name}" (${prop.type}).`,
      ...at(opening.loc),
    });
  }
}

function checkValue(
  component: Component,
  name: string,
  type: string,
  attribute: JSXAttribute,
  issues: Issue[],
): void {
  const literals = literalValues(type);
  if (!literals) return;
  const value = attribute.value;
  const expression = value?.type === 'JSXExpressionContainer' ? value.expression : undefined;
  let literal: string | undefined;
  if (literals.kind === 'string') {
    if (value?.type === 'StringLiteral') literal = value.value;
    else if (expression?.type === 'StringLiteral') literal = expression.value;
  } else if (expression?.type === 'NumericLiteral') {
    literal = String(expression.value);
  } else if (value?.type === 'StringLiteral') {
    issues.push({
      severity: 'error',
      message: `${component.name} prop "${name}" takes a number: write ${name}={${value.value}}, not ${name}="${value.value}".`,
      ...at(attribute.loc),
    });
    return;
  }
  if (literal === undefined || literals.values.has(literal)) return;
  const show = (v: string) => (literals.kind === 'string' ? `"${v}"` : `{${v}}`);
  const typo = literals.kind === 'string' ? closest(literal, literals.values) : undefined;
  issues.push({
    severity: 'error',
    message:
      `${component.name} prop "${name}" does not accept ${show(literal)}.` +
      (typo ? ` Did you mean "${typo}"?` : '') +
      ` Allowed: ${[...literals.values]
        .sort(literals.kind === 'number' ? (a, b) => Number(a) - Number(b) : undefined)
        .map(show)
        .join(', ')}.`,
    ...at(attribute.loc),
  });
}

type Parsed = { ast: ReturnType<typeof parse>; issues: Issue[] };

function tryParse(code: string): Parsed {
  try {
    const ast = parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript'],
      errorRecovery: true,
    });
    const issues = (ast.errors ?? []).map((error) => ({
      severity: 'error' as const,
      message: `The code does not parse: ${error.reasonCode ?? error.code}`,
      ...(error.loc ? { line: error.loc.line, column: error.loc.column + 1 } : {}),
    }));
    return { ast, issues };
  } catch (error) {
    const { message, loc } = error as { message: string; loc?: { line: number; column: number } };
    return {
      ast: parse('', { sourceType: 'module' }),
      issues: [
        {
          severity: 'error',
          message: `The code does not parse: ${message}`,
          ...(loc ? { line: loc.line, column: loc.column + 1 } : {}),
        },
      ],
    };
  }
}

/** Leading imports, then the rest wrapped in a fragment, on the same lines. */
const asSnippet = (code: string) =>
  code.replace(
    /^((?:\s*import\b[^;]*;[^\n]*\n)*)([\s\S]*)$/,
    (_, imports: string, rest: string) => `${imports}<>${rest.replace(/;\s*$/, '')}</>`,
  );

/**
 * Code out of a Markdown fence, on the same lines. With the fence it is a template string, in which
 * nothing would be checked.
 */
const withoutFence = (code: string) =>
  code.replace(/^(\s*)```[^\n`]*\n([\s\S]*?)(?:\n[ \t]*```\s*)?$/, '$1\n$2');

/**
 * Checks code that uses Officina: modules and names it imports, the props it
 * passes, and the values of props that take a fixed set of strings. It does
 * not type-check: run the project's compiler for that. Snippets, such as two
 * sibling elements without a wrapper, are accepted too.
 */
export function checkUsage(data: AgentData, source: string): Issue[] {
  const code = withoutFence(source);
  let { ast, issues } = tryParse(code);
  if (issues.length > 0) {
    const snippet = tryParse(asSnippet(code));
    if (snippet.issues.length === 0) ({ ast, issues } = snippet);
  }

  const inherited = new Set(data.inheritedProps);
  /** Local name → Officina component it refers to. */
  const locals = new Map<string, Component>();
  /** Local names of `import * as X` from Officina modules. */
  const namespaces = new Map<string, string>();
  /** Every name the file declares or imports. */
  const declared = new Set<string>();

  walk(ast.program, (node) => {
    if (node.type === 'ImportDeclaration') {
      for (const s of node.specifiers) declared.add(s.local.name);
      if (!node.source.value.startsWith('@officina/')) return;
      if (node.importKind === 'type') return;
      checkImport(data, node, issues);
      for (const s of node.specifiers) {
        if (s.type === 'ImportNamespaceSpecifier') namespaces.set(s.local.name, node.source.value);
        if (s.type !== 'ImportSpecifier' || s.importKind === 'type') continue;
        const name = s.imported.type === 'Identifier' ? s.imported.name : s.imported.value;
        const component = data.components[name];
        if (component && exportedBy(data, node.source.value)?.has(name)) {
          locals.set(s.local.name, component);
        }
      }
    } else if (
      (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') &&
      node.id
    ) {
      declared.add(node.id.name);
    } else if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier') {
      declared.add(node.id.name);
    } else if (node.type === 'ObjectPattern') {
      // `const { Button } = ours`, or the props of a function.
      for (const property of node.properties) {
        const value = property.type === 'RestElement' ? property.argument : property.value;
        const target = value.type === 'AssignmentPattern' ? value.left : value;
        if (target.type === 'Identifier') declared.add(target.name);
      }
    }
  });

  const missing = new Map<string, SourceLocation | null | undefined>();
  walk(ast.program, (node) => {
    if (node.type !== 'JSXElement') return;
    const opening = node.openingElement;
    let component: Component | undefined;
    if (opening.name.type === 'JSXIdentifier') {
      const name = opening.name.name;
      component = locals.get(name);
      if (!component && /^[A-Z]/.test(name) && !declared.has(name) && data.components[name]) {
        if (!missing.has(name)) missing.set(name, opening.loc);
      }
    } else if (
      opening.name.type === 'JSXMemberExpression' &&
      opening.name.object.type === 'JSXIdentifier' &&
      namespaces.has(opening.name.object.name)
    ) {
      const specifier = namespaces.get(opening.name.object.name) ?? '';
      const name = opening.name.property.name;
      if (exportedBy(data, specifier)?.has(name)) component = data.components[name];
      else {
        issues.push({
          severity: 'error',
          message: `"${specifier}" does not export ${name}.`,
          ...at(opening.loc),
        });
      }
    }
    if (component) checkElement(component, opening, node, inherited, issues);
  });

  for (const [name, loc] of missing) {
    issues.push({
      severity: 'warning',
      message: `${name} is used but not imported. Officina exports it from "${data.components[name].import}".`,
      ...at(loc),
    });
  }

  return issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || (a.column ?? 0) - (b.column ?? 0));
}
