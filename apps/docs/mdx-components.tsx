import defaultComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

import { ComponentIndex } from '@/components/component-index';
import { Demo } from '@/components/demo';
import { PropsTable } from '@/components/props-table';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultComponents,
    ComponentIndex,
    Demo,
    PropsTable,
    ...components,
  };
}
