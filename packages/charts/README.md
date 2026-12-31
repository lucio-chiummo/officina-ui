# Officina UI: Charts

Line, bar, pie and other charts for Officina UI, built on ECharts.

```bash
pnpm add @officina/charts @officina/ui
```

Set up `@officina/ui` first, as the
[installation guide](https://officina-ui-docs.vercel.app/docs/installation)
describes. Its stylesheet covers this package too. Keep both at the same version.

```tsx
import { LineChart } from '@officina/charts';

<LineChart data={[{ month: 'Jan', sales: 12 }]} xKey="month" series={[{ dataKey: 'sales' }]} />;
```

## License

Apache-2.0 © Lucio Chiummo
