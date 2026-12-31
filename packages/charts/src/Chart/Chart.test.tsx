import { render } from '@testing-library/react';
import { expect, it } from 'vitest';

import { BarChart } from './Chart';

it('renders Chart container', () => {
  const { container } = render(
    <BarChart
      data={[{ month: 'Jan', revenue: 42 }]}
      xKey="month"
      series={[{ dataKey: 'revenue', name: 'Revenue' }]}
    />,
  );

  // ECharts renders to canvas — assert the chart frame wrapper mounts.
  expect(container.firstChild).toBeInTheDocument();
});
