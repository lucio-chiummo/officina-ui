import type { AgentData, Component, Status } from './data.js';

export type SearchResult = {
  name: string;
  import: string;
  description: string;
  status?: Status;
  score: number;
};

/**
 * Prefers stable components among similar matches. Less than a match in the
 * name is worth, so a beta component that fits better still comes first.
 */
const STATUS_BONUS: Record<Status, number> = { stable: 6, beta: 3, experimental: 0 };

const words = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);

/** People ask for "tooltips", and the component is called Tooltip. */
const singular = (query: string): string =>
  query
    .split(/\s+/)
    .map((word) =>
      word.length < 4
        ? word
        : word
            .replace(/ies$/, 'y')
            .replace(/(x|ch|sh|ss)es$/, '$1')
            .replace(/([^s])s$/, '$1'),
    )
    .join(' ');

/** Splits `DateRangePicker` into `date range picker`. */
const spaced = (name: string): string =>
  name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .toLowerCase();

function score(component: Component, query: string, terms: string[], data: AgentData): number {
  const name = component.name.toLowerCase();
  const nameWords = words(spaced(component.name));
  const description = words(component.description);
  const props = component.props.map((prop) => prop.name.toLowerCase());
  const page = component.page ? data.pages[component.page] : undefined;
  const pageWords = page ? new Set(words(`${page.title} ${page.markdown}`)) : new Set<string>();

  let total = 0;
  if (name === query.replace(/\s+/g, '')) total += 100;
  else if (name.includes(query.replace(/\s+/g, ''))) total += 40;
  for (const term of terms) {
    if (nameWords.includes(term)) total += 20;
    else if (nameWords.some((word) => word.startsWith(term))) total += 10;
    if (description.includes(term)) total += 8;
    else if (description.some((word) => word.startsWith(term))) total += 4;
    if (props.includes(term)) total += 3;
    if (pageWords.has(term)) total += 2;
  }
  return total;
}

/** Exported functions and hooks, such as `toast` or `useMediaQuery`, as entries without props. */
export function otherExports(data: AgentData): Component[] {
  const found = new Map<string, Component>();
  const modules = Object.entries(data.exports).sort(
    ([a, x], [b, y]) =>
      Number(a === '@officina/ui') - Number(b === '@officina/ui') ||
      x.values.length - y.values.length,
  );
  for (const [specifier, list] of modules) {
    for (const name of list.values) {
      if (data.components[name] || found.has(name) || !/^[a-z]/.test(name)) continue;
      const kind = /^use[A-Z]/.test(name) ? 'React hook' : 'Function';
      found.set(name, { name, import: specifier, description: `${kind}.`, props: [] });
    }
  }
  return [...found.values()];
}

/** Ranks components by how well their name, description, props and docs match `query`. */
export function searchComponents(data: AgentData, query: string, limit = 10): SearchResult[] {
  const normalized = query.trim().toLowerCase();
  if (words(normalized).length === 0) return [];
  const queries = [...new Set([normalized, singular(normalized)])];
  return [...Object.values(data.components), ...otherExports(data)]
    .map((component) => {
      const base = Math.max(...queries.map((asked) => score(component, asked, words(asked), data)));
      // Ties go to the component a page is about, over its parts.
      const ownPage = component.page?.endsWith(`/${component.name.toLowerCase()}`) ?? false;
      return {
        name: component.name,
        import: component.import,
        description: component.description,
        ...(component.status ? { status: component.status } : {}),
        score:
          base > 0
            ? base + (ownPage ? 1 : 0) + (component.status ? STATUS_BONUS[component.status] : 0)
            : 0,
      };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** Edit distance, for "did you mean" hints. */
export function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

/** The closest of `options` to `name`, if close enough to be a likely typo. */
export function closest(name: string, options: Iterable<string>): string | undefined {
  let best: string | undefined;
  let bestDistance = Infinity;
  const lower = name.toLowerCase();
  for (const option of options) {
    const d = distance(lower, option.toLowerCase());
    if (d < bestDistance) {
      best = option;
      bestDistance = d;
    }
  }
  return best !== undefined && bestDistance <= Math.max(2, Math.floor(name.length / 3))
    ? best
    : undefined;
}
