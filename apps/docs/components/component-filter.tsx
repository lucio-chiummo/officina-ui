'use client';

import Link from 'next/link';
import { useState } from 'react';

import { StatusBadge } from '@/components/status-badge';
import { STATUS_SUMMARY, STATUSES, type Status } from '@/lib/status';

type Item = { title: string; url: string; status: Status };

const FILTERS = ['all', ...STATUSES] as const;

export function ComponentFilter({ components }: { components: Item[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const shown = components.filter((c) => filter === 'all' || c.status === filter);

  return (
    <div className="not-prose my-4">
      <div role="group" aria-label="Filter components by status" className="flex flex-wrap gap-2">
        {FILTERS.map((name) => {
          const count =
            name === 'all' ? components.length : components.filter((c) => c.status === name).length;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
              className={`rounded-md border px-3 py-1 text-sm capitalize ${
                filter === name
                  ? 'border-fd-primary bg-fd-primary text-fd-primary-foreground'
                  : 'border-fd-border bg-fd-card text-fd-foreground hover:bg-fd-muted'
              }`}
            >
              {name} ({count})
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="text-fd-muted-foreground my-3 text-sm">
        {filter === 'all'
          ? `Showing all ${shown.length} components.`
          : `${shown.length} components. ${STATUS_SUMMARY[filter]}.`}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {shown.map((component) => (
          <li key={component.url}>
            <Link
              href={component.url}
              className="border-fd-border bg-fd-card hover:bg-fd-muted flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
            >
              {component.title}
              <StatusBadge status={component.status} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
