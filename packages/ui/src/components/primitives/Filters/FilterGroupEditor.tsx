import { lazy, Suspense } from 'react';

import type { FilterGroupEditorProps } from './FilterGroupEditorPanel';

export type { FilterGroupEditorProps } from './FilterGroupEditorPanel';

const LazyFilterGroupEditorPanel = lazy(() =>
  import('./FilterGroupEditorPanel').then((module) => ({ default: module.FilterGroupEditorPanel })),
);

export function FilterGroupEditor(props: FilterGroupEditorProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="oui:h-28 oui:rounded-md oui:border oui:border-dashed oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)]"
        />
      }
    >
      <LazyFilterGroupEditorPanel {...props} />
    </Suspense>
  );
}
