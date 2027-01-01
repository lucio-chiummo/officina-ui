import { docs } from '@/.source/server';
import { loader } from 'fumadocs-core/source';

export const source = loader({
  baseUrl: '/docs',
  source: docs.toFumadocsSource(),
});

type DocPage = (typeof source)['$inferPage'];

/** The pages of components, which all have a status, sorted by name. */
export function componentPages() {
  return source
    .getPages()
    .filter((page) => page.slugs[0] === 'components')
    .flatMap((page) =>
      page.data.status
        ? [{ ...page, data: { ...page.data, status: page.data.status } } satisfies DocPage]
        : [],
    )
    .sort((a, b) => a.data.title.localeCompare(b.data.title));
}
