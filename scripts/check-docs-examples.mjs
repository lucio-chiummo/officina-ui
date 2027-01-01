// Type-checks every `ts` and `tsx` example in the docs and the package READMEs
// against the built packages. Run `pnpm build:ui` first.
//
// Examples leave things out on purpose: `<Results />`, `save`, `customers`. Such a
// name becomes `any`, unless an @officina package exports it: then an import is missing.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { globSync } from 'glob';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(root, 'apps/docs');
const packages = globSync('packages/*/package.json', { cwd: root }).map((file) =>
  join(root, dirname(file)),
);

// `open={open}` means state the example left out, not `window.open`.
const BROWSER_GLOBALS = new Set(['close', 'event', 'history', 'name', 'open', 'status', 'stop']);
// Packages an example uses that nothing in this repo depends on.
const NOT_INSTALLED = { '@ag-ui/client': ['HttpAgent', 'ResumeEntry'] };
const UNKNOWN_NAME = new Set([2304, 2552, 18004]);
const IMPLICIT_ANY = new Set([7006, 7031]);
const MISSING_PROP = 2741;
const SPREAD_UNKNOWN = 2698;

const options = {
  jsx: ts.JsxEmit.ReactJSX,
  lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  noEmit: true,
  skipLibCheck: true,
  strict: true,
  target: ts.ScriptTarget.ES2022,
  types: [],
};

function assume(name) {
  return `export const ${name}: any; export type ${name} = any;`;
}

function parse(code) {
  return ts.createSourceFile('example.tsx', code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
}

/** Elements next to each other, as in `<Tag /> <Tag />`, only compile inside a fragment. */
function compilable(code) {
  if (parse(code).parseDiagnostics.length === 0) return code;
  const imports = parse(code).statements.filter(ts.isImportDeclaration);
  const end = imports.at(-1)?.end ?? 0;
  // No line breaks, so that the line numbers stay right.
  const wrapped = `${code.slice(0, end)};<>${code.slice(end).trimEnd().replace(/;$/, '')}</>;`;
  return parse(wrapped).parseDiagnostics.length === 0 ? wrapped : code;
}

function importsOf(code) {
  return parse(code)
    .statements.filter(ts.isImportDeclaration)
    .flatMap(({ importClause }) => {
      const bindings = importClause?.namedBindings;
      const named = bindings && ts.isNamedImports(bindings) ? bindings.elements : [];
      return [importClause?.name, ...named.map((element) => element.name)]
        .filter(Boolean)
        .map((name) => name.text);
    });
}

const files = globSync(['apps/docs/content/docs/**/*.mdx', 'README.md', 'packages/*/README.md'], {
  cwd: root,
  ignore: '**/node_modules/**',
}).sort();

const examples = new Map();
for (const file of files) {
  const source = readFileSync(join(root, file), 'utf8');
  const imported = new Set();
  for (const match of source.matchAll(/^```(?:ts|tsx)\b[^\n]*\n([\s\S]*?)^```/gm)) {
    const line = source.slice(0, match.index).split('\n').length;
    const path = join(docs, `__example-${examples.size}.tsx`);
    // A later example on a page may use what an earlier one imported.
    examples.set(path, { code: compilable(match[1]), earlier: new Set(imported), file, line });
    for (const name of importsOf(match[1])) imported.add(name);
  }
}

// Their imports are `any`.
const ambientPath = join(docs, '__ambient.d.ts');
const exportsPath = join(docs, '__exports.ts');
const officina = packages
  .filter((dir) => existsSync(join(dir, 'dist/index.d.ts')))
  .map((dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name);
// Every package but the MCP server, which has no components.
if (officina.length < packages.length - 1) {
  console.error('The packages are not built: run pnpm build:ui first.');
  process.exit(1);
}

const virtual = new Map([
  [
    ambientPath,
    Object.entries(NOT_INSTALLED)
      .map(([name, names]) => `declare module '${name}' { ${names.map(assume).join(' ')} }`)
      .join('\n'),
  ],
  [exportsPath, officina.map((name, i) => `import * as p${i} from '${name}'; p${i};`).join('\n')],
  ...[...examples].map(([path, { code }]) => [path, code]),
]);

const host = ts.createCompilerHost(options);
const { fileExists, getSourceFile, readFile } = host;
const sources = new Map();
host.fileExists = (path) => virtual.has(path) || fileExists(path);
host.readFile = (path) => virtual.get(path) ?? readFile(path);
host.getSourceFile = (path, ...rest) => {
  if (virtual.has(path)) {
    return ts.createSourceFile(path, virtual.get(path), ts.ScriptTarget.ES2022, true);
  }
  if (!sources.has(path)) sources.set(path, getSourceFile(path, ...rest));
  return sources.get(path);
};
host.resolveModuleNameLiterals = (literals, containing) => {
  // Examples also import dependencies of the packages, which the docs site does not have.
  const from = virtual.has(containing) ? [docs, ...packages] : [dirname(containing)];
  return literals.map(({ text }) => {
    for (const dir of from) {
      const result = ts.resolveModuleName(text, join(dir, '_.ts'), options, host);
      if (result.resolvedModule) return result;
    }
    return { resolvedModule: undefined };
  });
};

function check() {
  return ts.createProgram([...virtual.keys()], options, host);
}

const errors = [];
function report({ file, line }, offset, text) {
  errors.push(`${file}:${line + 1 + offset}  ${text}`);
}

// First pass: find the names each example assumes.
let program = check();
let checker = program.getTypeChecker();
const exported = new Map();
program
  .getSourceFile(exportsPath)
  .statements.filter(ts.isImportDeclaration)
  .forEach((node) => {
    const module = checker.getSymbolAtLocation(node.moduleSpecifier);
    if (!module) throw new Error(`Cannot resolve ${node.moduleSpecifier.getText()}`);
    for (const symbol of checker.getExportsOfModule(module)) {
      if (!exported.has(symbol.name)) exported.set(symbol.name, node.moduleSpecifier.text);
    }
  });

for (const [path, example] of examples) {
  const source = program.getSourceFile(path);
  const assumed = new Set();
  for (const { code, length, start } of program.getSemanticDiagnostics(source)) {
    if (!UNKNOWN_NAME.has(code)) continue;
    const name = source.text.slice(start, start + length);
    if (assumed.has(name)) continue;
    assumed.add(name);
    if (exported.has(name) && !example.earlier.has(name)) {
      const { line } = source.getLineAndCharacterOfPosition(start);
      report(example, line, `'${name}' is not imported; ${exported.get(name)} exports it.`);
    }
  }
  const visit = (node) => {
    if (ts.isIdentifier(node) && BROWSER_GLOBALS.has(node.text)) {
      const symbol = ts.isShorthandPropertyAssignment(node.parent)
        ? checker.getShorthandAssignmentValueSymbol(node.parent)
        : checker.getSymbolAtLocation(node);
      const declaration = symbol?.declarations?.[0];
      if (
        declaration?.getSourceFile().fileName.endsWith('lib.dom.d.ts') &&
        ts.isSourceFile(
          ts.findAncestor(declaration, (n) => ts.isStatement(n) || ts.isSourceFile(n)).parent,
        ) &&
        (ts.isVariableDeclaration(declaration) || ts.isFunctionDeclaration(declaration))
      ) {
        assumed.add(node.text);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);

  const declarations = [...assumed].map((name) =>
    exported.has(name)
      ? `import { ${name} } from '${exported.get(name)}';`
      : `declare const ${name}: any; type ${name} = any;`,
  );
  example.assumes = assumed.size > 0;
  virtual.set(path, `${example.code}\n${declarations.join('\n')}\nexport {};\n`);
}

/** `photos.map((photo) => …)`: untyped only because `photos` was left out. */
function comesFromAssumption(source, start) {
  let node = ts.findAncestor(tokenAt(source, start), ts.isFunctionLike);
  for (; node; node = node.parent) {
    if (ts.isCallExpression(node) && checker.getTypeAtLocation(node.expression).flags & 1) {
      return true;
    }
    if (ts.isJsxOpeningLikeElement(node) && checker.getTypeAtLocation(node.tagName).flags & 1) {
      return true;
    }
    if (ts.isStatement(node)) return false;
  }
  return false;
}

/** `<Modal>{/* form fields *\/}</Modal>`: the comment stands for the children. */
function hasPlaceholderChild(source, start) {
  const element = ts.findAncestor(tokenAt(source, start), ts.isJsxElement);
  return element?.children.some((child) => ts.isJsxExpression(child) && !child.expression);
}

function tokenAt(source, position) {
  let found = source;
  const visit = (node) => {
    if (node.getStart(source) <= position && position < node.end) {
      found = node;
      ts.forEachChild(node, visit);
    }
  };
  ts.forEachChild(source, visit);
  return found;
}

// Second pass: what is left is wrong in the example itself.
program = check();
checker = program.getTypeChecker();
for (const [path, example] of examples) {
  const source = program.getSourceFile(path);
  const diagnostics = [
    ...program.getSyntacticDiagnostics(source),
    ...program.getSemanticDiagnostics(source),
  ];
  for (const { code, messageText, start } of diagnostics) {
    const text = ts.flattenDiagnosticMessageText(messageText, '\n    ');
    // `items={photos}`: a generic component infers `unknown` from `any`.
    if (
      example.assumes &&
      (code === SPREAD_UNKNOWN || /^(Type )?'.*'.*'unknown'|^Type 'unknown'/.test(text))
    )
      continue;
    if (IMPLICIT_ANY.has(code) && comesFromAssumption(source, start)) continue;
    if (code === MISSING_PROP && hasPlaceholderChild(source, start)) continue;
    const { line } = source.getLineAndCharacterOfPosition(start);
    report(example, line, `TS${code}: ${text}`);
  }
  // TypeScript does not check `import './file.css'`.
  for (const { moduleSpecifier } of source.statements.filter(ts.isImportDeclaration)) {
    const [, name, file] = /^@officina\/([\w-]+)\/(.+\.css)$/.exec(moduleSpecifier.text) ?? [];
    if (!name) continue;
    const manifest = JSON.parse(readFileSync(join(root, 'packages', name, 'package.json'), 'utf8'));
    if (!manifest.exports[`./${file}`])
      report(example, 0, `${moduleSpecifier.text} is not exported.`);
  }
}

if (errors.length > 0) console.error(errors.join('\n'));
console.log(
  `${examples.size} examples in ${new Set([...examples.values()].map((e) => e.file)).size} files, ${errors.length} errors.`,
);
process.exit(errors.length > 0 ? 1 : 0);
