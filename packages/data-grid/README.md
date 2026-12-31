# Officina UI: Data grid

Data tables, filters and export for Officina UI, built on TanStack Table.

```bash
pnpm add @officina/data-grid @officina/ui @tanstack/react-table
```

Set up `@officina/ui` first, as the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation)
describes. Its stylesheet covers this package too. Keep both at the same version.

```tsx
import { DataTable } from '@officina/data-grid';

<DataTable data={[{ name: 'Ada' }]} columns={[{ accessorKey: 'name', header: 'Name' }]} />;
```

## License

Apache-2.0 © Lucio Chiummo
