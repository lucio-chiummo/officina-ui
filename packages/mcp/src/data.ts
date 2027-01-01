import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Prop = {
  name: string;
  type: string;
  required: boolean;
  defaultValue: string | null;
  description: string;
};

/** How much a component is guaranteed to stay the same. */
export type Status = 'stable' | 'beta' | 'experimental';

export type Component = {
  name: string;
  /** Module to import it from, such as `@officina/ui/button`. */
  import: string;
  description: string;
  /** Missing in data from versions that had no labels yet, and on functions. */
  status?: Status;
  /** Key in `pages` of the page that documents it. */
  page?: string;
  props: Prop[];
  /** Also accepts the props in `inheritedProps`, such as HTML attributes. */
  forwardsInherited?: boolean;
  /** Props it declares that the docs leave out, such as `className`. */
  otherProps?: string[];
  /** The native element it renders, when it adds no props of its own. */
  inheritsElement?: string;
  /** For props typed as a union: the props of each alternative. Pass all required props of one. */
  variants?: { required: string[]; optional: string[] }[];
};

export type Token = { name: string; group: string; light: string; dark?: string };

export type Page = { title: string; description: string; url: string; markdown: string };

export type AgentData = {
  schema: number;
  docsUrl: string;
  components: Record<string, Component>;
  /** Module specifier → what it exports. */
  exports: Record<string, { values: string[]; types: string[] }>;
  inheritedProps: string[];
  tokens: Token[];
  pages: Record<string, Page>;
};

export type LoadedData = {
  data: AgentData;
  /** Version of @officina/ui the data describes. */
  version: string;
  /** Where the data came from: the project's own install, or the copy in this package. */
  source: 'project' | 'bundled';
  path: string;
  /** Why the bundled copy is in use. */
  reason?: string;
};

const SUPPORTED_SCHEMA = 1;

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

/**
 * The copy built into this package, from the @officina/ui it was released with.
 * The build puts it in dist/ui; tests read the source package.
 */
function bundled(reason: string): LoadedData {
  const here = dirname(fileURLToPath(import.meta.url));
  const dir = [join(here, 'ui'), join(here, '../../ui')].find((candidate) =>
    existsSync(join(candidate, 'agent/data.json')),
  );
  if (!dir) throw new Error('@officina/mcp is missing its data file. Reinstall the package.');
  const path = join(dir, 'agent/data.json');
  return {
    data: readJson<AgentData>(path),
    version: readJson<{ version: string }>(join(dir, 'package.json')).version,
    source: 'bundled',
    path,
    reason,
  };
}

/**
 * Reads the data of the @officina/ui installed in `projectDir`, so agents see
 * the props of the version the project uses. Falls back to the bundled copy when
 * the project has no @officina/ui, or one too old to ship the data.
 */
export function loadData(projectDir: string): LoadedData {
  // Node's own lookup, without its export conditions: older versions export no package.json.
  let pkgPath: string | undefined;
  for (let dir = resolve(projectDir); ; dir = dirname(dir)) {
    const candidate = join(dir, 'node_modules/@officina/ui/package.json');
    if (existsSync(candidate)) {
      pkgPath = candidate;
      break;
    }
    if (dirname(dir) === dir) break;
  }
  if (!pkgPath) return bundled(`@officina/ui is not installed in ${projectDir}`);
  const path = join(dirname(pkgPath), 'agent/data.json');
  const version = readJson<{ version: string }>(pkgPath).version;
  if (!existsSync(path)) {
    return bundled(
      `@officina/ui ${version} in this project is older than the first version with agent data`,
    );
  }
  const data = readJson<AgentData>(path);
  if (data.schema !== SUPPORTED_SCHEMA) {
    return bundled(
      `@officina/ui ${version} uses agent data format ${data.schema}; update @officina/mcp`,
    );
  }
  return { data, version, source: 'project', path };
}
