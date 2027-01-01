import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import * as charts from './Chart';

const cells = () => screen.getAllByRole('row').map((row) => row.textContent);
const series = [{ dataKey: 'revenue', name: 'Revenue' }, { dataKey: 'costs' }];
const data = [
  { month: 'Jan', revenue: 42, costs: 7 },
  { month: 'Feb', revenue: 50, costs: 9 },
];

it.each([
  ['LineChart', 'Line chart'],
  ['BarChart', 'Bar chart'],
  ['AreaChart', 'Area chart'],
  ['StackedBarChart', 'Bar chart'],
] as const)('%s has a name, and a table of its data', (chart, name) => {
  const Chart = charts[chart];
  const { rerender } = render(<Chart data={data} xKey="month" series={series} />);
  expect(screen.getByRole('img', { name })).toBeInTheDocument();
  rerender(<Chart data={data} xKey="month" series={series} aria-label="Money by month" />);
  expect(screen.getByRole('img', { name: 'Money by month' })).toBeInTheDocument();
  const table = screen.getByRole('table', { name: 'Money by month' });
  expect(within(table).getByRole('rowheader', { name: 'Jan' })).toBeInTheDocument();
  expect(cells()).toEqual(['CategoryRevenuecosts', 'Jan427', 'Feb509']);
});

it('lists the data of the other charts', () => {
  const table = (chart: React.ReactElement) => {
    const { unmount } = render(chart);
    expect(screen.getByRole('img')).toHaveAccessibleName();
    const rows = cells();
    unmount();
    return rows;
  };
  const steps = [
    { name: 'Visits', value: 90 },
    { name: 'Sales', value: -4 },
  ];
  expect(
    table(<charts.PieChart data={[{ os: 'Linux', share: 3 }]} nameKey="os" valueKey="share" />),
  ).toEqual(['NameValue', 'Linux3']);
  expect(table(<charts.FunnelChart data={steps} />)).toEqual(['NameValue', 'Visits90', 'Sales-4']);
  expect(table(<charts.WaterfallChart data={steps} />)).toEqual([
    'NameValue',
    'Visits90',
    'Sales-4',
  ]);
  expect(
    table(
      <charts.TreemapChart
        data={[{ name: 'src', value: 5, children: [{ name: 'lib', value: 2 }] }]}
      />,
    ),
  ).toEqual(['NameValue', 'src5', 'src / lib2']);
  expect(
    table(
      <charts.RadarChart categories={['Speed', 'Price']} series={[{ name: 'A', data: [1, 2] }]} />,
    ),
  ).toEqual(['CategoryA', 'Speed1', 'Price2']);
  expect(table(<charts.GaugeChart value={60} label="Load" />)).toEqual([
    'NameValue',
    'Load60 / 100',
  ]);
  expect(
    table(
      <charts.HeatmapChart data={[[1, 0, 8]]} xLabels={['Mon', 'Tue']} yLabels={['Morning']} />,
    ),
  ).toEqual(['CategoryMonTue', 'Morning8']);
  expect(table(<charts.ScatterChart data={[{ x: 1, y: 2, size: 9 }]} xLabel="Age" />)).toEqual([
    'AgeYSize',
    '129',
  ]);
  expect(
    table(
      <charts.SankeyChart
        nodes={[{ name: 'a' }, { name: 'b' }]}
        links={[{ source: 'a', target: 'b', value: 3 }]}
      />,
    ),
  ).toEqual(['FromToValue', 'ab3']);
  expect(
    table(
      <charts.CandlestickChart data={[{ date: '1 May', open: 1, close: 2, low: 0, high: 3 }]} />,
    ),
  ).toEqual(['DateOpenCloseLowHigh', '1 May1203']);
});

it('lists at most 100 rows', () => {
  const many = Array.from({ length: 130 }, (_, i) => ({ month: i, revenue: i, costs: i }));
  render(<charts.LineChart data={many} xKey="month" series={series} />);
  expect(screen.getAllByRole('row')).toHaveLength(101);
  expect(screen.getByText('30 more rows are not listed.')).toBeInTheDocument();
});

it('has the zoom slider of a candlestick chart for the keyboard', () => {
  const point = { open: 1, close: 2, low: 0, high: 3 };
  const days = ['1 May', '2 May', '3 May'].map((date) => ({ date, ...point }));
  const { rerender } = render(<charts.CandlestickChart data={days} />);
  expect(screen.getByRole('slider', { name: 'First date shown' })).toHaveAttribute(
    'aria-valuetext',
    '1 May',
  );
  expect(screen.getByRole('slider', { name: 'Last date shown' })).toHaveAttribute(
    'aria-valuetext',
    '3 May',
  );
  rerender(<charts.CandlestickChart data={days} showZoom={false} />);
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
});
