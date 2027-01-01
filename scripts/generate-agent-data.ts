/**
 * Writes packages/ui/agent/data.json: what coding agents need to use Officina
 * correctly. @officina/mcp serves it, read from the version a project has
 * installed, so agents see the props of that version.
 *
 * Inputs: apps/docs/lib/component-props.json (run `pnpm docs:props` first), the
 * docs pages, tokens.css, and the exports of every entry point.
 *
 * Run: pnpm agent:generate
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

import { entries } from '../packages/ui/scripts/entries.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = 'https://officina-ui-docs.vercel.app';
const SPLIT_PACKAGES = ['a2ui', 'ai', 'charts', 'data-grid', 'editor', 'media', 'scheduler'];

type PropDoc = {
  name: string;
  type: string;
  required: boolean;
  defaultValue: string | null;
  description: string;
};
type ComponentDoc = {
  name: string;
  description: string;
  props: PropDoc[];
  inheritsElement?: string;
};

const componentProps = JSON.parse(
  readFileSync(join(root, 'apps/docs/lib/component-props.json'), 'utf8'),
) as Record<string, ComponentDoc>;
const inheritedProps = JSON.parse(
  readFileSync(join(root, 'apps/docs/lib/inherited-props.json'), 'utf8'),
) as string[];

// ── Exports of every entry point ──────────────────────────────────────────────

/** Module specifier → its source file. */
const modules: Record<string, string> = {
  '@officina/ui': join(root, 'packages/ui/src/index.tsx'),
  ...Object.fromEntries(
    Object.entries(entries as Record<string, string>).map(([name, path]) => [
      `@officina/ui/${name}`,
      join(root, 'packages/ui/src', path),
    ]),
  ),
  ...Object.fromEntries(
    SPLIT_PACKAGES.map((pkg) => [`@officina/${pkg}`, join(root, `packages/${pkg}/src/index.ts`)]),
  ),
};

/** Props accepted by each alternative, for components whose props are a union of types. */
type Variant = { required: string[]; optional: string[] };
const variantsOf: Record<string, Variant[]> = {};
/** What the props type of each component accepts besides its documented props. */
const acceptsOf: Record<string, { inherited: boolean; own: string[] }> = {};

/** Props React gives every component, which say nothing about what it forwards. */
const REACT_PROPS = new Set(['key', 'ref', 'children']);

const fromLibrary = (prop: ts.Symbol) =>
  prop.declarations?.every((d) => d.getSourceFile().fileName.includes('node_modules')) ?? false;

function readProps(checker: ts.TypeChecker, name: string, symbol: ts.Symbol, at: ts.Node): void {
  if (acceptsOf[name] || !/^[A-Z]/.test(name)) return;
  const type = checker.getTypeOfSymbolAtLocation(symbol, at);
  const props = type.getCallSignatures()[0]?.getParameters()[0];
  if (!props) return;
  const propsType = checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(props, at));
  const members = propsType.isUnion() ? propsType.types : [propsType];
  const all = members.flatMap((member) => member.getProperties());
  acceptsOf[name] = {
    // HTML attributes, or the props of a wrapped library.
    inherited: all.some((prop) => !REACT_PROPS.has(prop.name) && fromLibrary(prop)),
    own: [...new Set(all.filter((prop) => !fromLibrary(prop)).map((prop) => prop.name))].sort(),
  };
  if (!propsType.isUnion() || propsType.types.length < 2) return;
  const variants = propsType.types.map((member) => {
    const required: string[] = [];
    const optional: string[] = [];
    for (const prop of member.getProperties()) {
      // Only props the component declares, not every attribute of a native element.
      const declaredHere = prop.declarations?.some(
        (d) => !d.getSourceFile().fileName.includes('node_modules'),
      );
      if (!declaredHere || REACT_PROPS.has(prop.name)) continue;
      (prop.flags & ts.SymbolFlags.Optional ? optional : required).push(prop.name);
    }
    return { required: required.sort(), optional: optional.sort() };
  });
  // A union of string literals, or of types that differ only in optional props, needs no variants.
  const distinct = new Set(variants.map((v) => v.required.join(',')));
  if (distinct.size > 1) variantsOf[name] = variants;
}

function readExports(): Record<string, { values: string[]; types: string[] }> {
  const configPath = join(root, 'packages/ui/tsconfig.json');
  const config = ts.getParsedCommandLineOfConfigFile(
    configPath,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (d) => {
        throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n'));
      },
    },
  );
  if (!config) throw new Error(`Cannot read ${configPath}`);
  const program = ts.createProgram(Object.values(modules), {
    ...config.options,
    noEmit: true,
    // The split packages import the core through its built types.
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const result: Record<string, { values: string[]; types: string[] }> = {};
  for (const [specifier, file] of Object.entries(modules)) {
    const source = program.getSourceFile(file);
    const symbol = source && checker.getSymbolAtLocation(source);
    if (!symbol) throw new Error(`No exports found for ${specifier} (${file})`);
    const values: string[] = [];
    const types: string[] = [];
    for (const exported of checker.getExportsOfModule(symbol)) {
      const target =
        exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
      const isValue = (target.flags & ts.SymbolFlags.Value) !== 0;
      (isValue ? values : types).push(exported.name);
      if (isValue && source) readProps(checker, exported.name, target, source);
    }
    result[specifier] = { values: values.sort(), types: types.sort() };
  }
  return result;
}

const exportsOf = readExports();

/** The entry point to recommend for a name: its own folder's, else the smallest that has it. */
function entryFor(name: string): string | undefined {
  const candidates = Object.entries(exportsOf)
    .filter(([specifier, list]) => specifier !== '@officina/ui' && list.values.includes(name))
    .sort(([, a], [, b]) => a.values.length - b.values.length);
  return (
    candidates[0]?.[0] ??
    (exportsOf['@officina/ui'].values.includes(name) ? '@officina/ui' : undefined)
  );
}

// ── Docs pages ────────────────────────────────────────────────────────────────

/** Same conversion as apps/docs/lib/llm-text.ts, minus the props tables. */
function toMarkdown(mdx: string): string {
  return mdx
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .split(/(^```[\s\S]*?^```$)/m)
    .map((part) =>
      part.startsWith('```')
        ? part
        : part
            .replace(/^import .*;\n/gm, '')
            .replace(/^<Demo[^>]*>[\s\S]*?^<\/Demo>\n?/gm, '')
            .replace(/^<ComponentIndex \/>\n?/gm, '')
            .replace(/^## API\n+/gm, '')
            .replace(/^<PropsTable name="[^"]+" \/>\n?/gm, '')
            .replace(/^<\/?Callout[^>]*>\n?/gm, '')
            .replace(/\]\(\/docs/g, `](${SITE_URL}/docs`),
    )
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function frontmatter(mdx: string, key: string): string {
  const block = mdx.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  return block.match(new RegExp(`^${key}:\\s*(.*)$`, 'm'))?.[1]?.trim() ?? '';
}

type Page = { title: string; description: string; url: string; markdown: string };

/** What each label promises: apps/docs/content/docs/support.mdx. */
const STATUSES = ['stable', 'beta', 'experimental'] as const;
type Status = (typeof STATUSES)[number];

/** Components without a page of their own. */
const STATUS_WITHOUT_PAGE: Record<string, Status> = { OfficinaProvider: 'stable' };

const pagesDir = join(root, 'apps/docs/content/docs');
const pages: Record<string, Page> = {};
/** Component → slug of the page that documents it. */
const pageOf: Record<string, string> = {};
/** Slug of a component page → the status in its front matter. */
const statusOf: Record<string, Status> = {};

for (const dir of ['', 'components']) {
  for (const file of readdirSync(join(pagesDir, dir)).filter((f) => f.endsWith('.mdx'))) {
    const mdx = readFileSync(join(pagesDir, dir, file), 'utf8');
    const slug = [dir, file.replace(/\.mdx$/, '')].filter(Boolean).join('/');
    const url = `${SITE_URL}/docs${slug === 'index' ? '' : `/${slug}`}`;
    pages[slug] = {
      title: frontmatter(mdx, 'title'),
      description: frontmatter(mdx, 'description'),
      url,
      markdown: toMarkdown(mdx),
    };
    if (dir === 'components' && file !== 'index.mdx') {
      const value = frontmatter(mdx, 'status');
      const status = STATUSES.find((known) => known === value);
      if (!status) {
        throw new Error(
          `${join(dir, file)} needs a front matter line "status:" with one of: ${STATUSES.join(', ')}`,
        );
      }
      statusOf[slug] = status;
    }
    for (const [, name] of mdx.matchAll(/<PropsTable name="([^"]+)" \/>/g)) pageOf[name] ??= slug;
  }
}

// ── Tokens ────────────────────────────────────────────────────────────────────

type Token = { name: string; group: string; light: string; dark?: string };

function readTokens(): Token[] {
  const css = readFileSync(join(root, 'packages/ui/src/tokens.css'), 'utf8');
  const tokens = new Map<string, Token>();
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    // Themes with more contrast only adjust some colours: agents should use the plain tokens.
    if (selector.includes('contrast')) continue;
    const dark = selector.includes('dark');
    let group = '';
    for (const line of body.split('\n')) {
      const heading = line.match(/\/\*\s*─*\s*(.+?)\s*─*\s*\*\//);
      if (heading) {
        group = heading[1];
        continue;
      }
      const decl = line.match(/^\s*(--[\w-]+)\s*:\s*(.+?);\s*$/);
      if (!decl) continue;
      const [, name, value] = decl;
      if (dark) {
        const token = tokens.get(name);
        if (token) token.dark = value;
        else tokens.set(name, { name, group, light: value, dark: value });
      } else {
        tokens.set(name, { name, group, light: value });
      }
    }
  }
  return [...tokens.values()];
}

// ── Output ────────────────────────────────────────────────────────────────────

type AgentComponent = {
  name: string;
  /** For props typed as a union: the props of each alternative. Pass all required props of one. */
  variants?: Variant[];
  import: string;
  description: string;
  /** Parts of a compound component have the status of the page that documents them. */
  status?: Status;
  page?: string;
  props: PropDoc[];
  /** Also accepts the props in `inheritedProps`, such as HTML attributes. */
  forwardsInherited?: boolean;
  /** Props it declares that the docs leave out, such as `className`. */
  otherProps?: string[];
  inheritsElement?: string;
};

const components: Record<string, AgentComponent> = {};
for (const [name, doc] of Object.entries(componentProps)) {
  const specifier = entryFor(name);
  // Documented, but not exported: an internal part.
  if (!specifier) continue;
  const slug = pageOf[name];
  const variants = variantsOf[name];
  const status = slug ? statusOf[slug] : STATUS_WITHOUT_PAGE[name];
  const accepts = acceptsOf[name];
  const documented = new Set(doc.props.map((prop) => prop.name));
  const otherProps = (accepts?.own ?? []).filter(
    (prop) => !documented.has(prop) && !REACT_PROPS.has(prop),
  );
  const props = doc.props.map((prop) => ({
    ...prop,
    // Docgen merges a union of props types and calls a prop required if any alternative needs it.
    required: variants ? variants.every((v) => v.required.includes(prop.name)) : prop.required,
  }));
  components[name] = {
    name,
    import: specifier,
    description: doc.description || (slug ? pages[slug].description : ''),
    ...(status ? { status } : {}),
    ...(slug ? { page: slug } : {}),
    props,
    ...(variants ? { variants } : {}),
    ...(accepts?.inherited || doc.inheritsElement ? { forwardsInherited: true } : {}),
    ...(otherProps.length > 0 ? { otherProps } : {}),
    ...(doc.inheritsElement ? { inheritsElement: doc.inheritsElement } : {}),
  };
}

const data = {
  $comment: 'Generated by scripts/generate-agent-data.ts. Read by @officina/mcp.',
  schema: 1,
  docsUrl: `${SITE_URL}/docs`,
  components,
  exports: exportsOf,
  inheritedProps,
  tokens: readTokens(),
  pages,
};

const target = join(root, 'packages/ui/agent/data.json');
writeFileSync(target, `${JSON.stringify(data, null, 1)}\n`);
console.log(
  `Wrote agent data: ${Object.keys(components).length} components, ${Object.keys(pages).length} pages, ${data.tokens.length} tokens.`,
);
