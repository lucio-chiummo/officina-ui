import { ComponentFilter } from '@/components/component-filter';
import { componentPages } from '@/lib/source';

/** Every component page with its status, and a filter. Used on the components overview. */
export function ComponentIndex() {
  return (
    <ComponentFilter
      components={componentPages().map((page) => ({
        title: page.data.title,
        url: page.url,
        status: page.data.status,
      }))}
    />
  );
}
