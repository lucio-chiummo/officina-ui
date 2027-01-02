'use client';

import { Breadcrumb } from '@officina/ui';

export function BreadcrumbDemo() {
  return (
    <Breadcrumb
      items={[
        { label: 'Dashboard', href: '/docs' },
        { label: 'Projects', href: '/docs/components' },
        { label: 'Officina' },
      ]}
    />
  );
}
