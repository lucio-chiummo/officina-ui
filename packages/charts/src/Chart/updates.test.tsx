import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import {
  GaugeChart,
  HeatmapChart,
  LineChart,
  SankeyChart,
  ScatterChart,
  WaterfallChart,
} from './Chart';
import { echarts } from './echarts-init';

type Option = {
  animation: boolean;
  legend: { show?: boolean };
  series: { id: string; data: unknown[]; stackStrategy?: string }[];
  tooltip: { formatter: (params: unknown) => string };
  visualMap: { min: number; max: number };
};
const latest = vi.hoisted((): { props: Record<string, unknown> } => ({ props: {} }));

vi.mock('echarts-for-react/lib/core', () => ({
  default: (props: Record<string, unknown>) => {
    latest.props = props;
    return <i data-testid="canvas" />;
  },
}));
beforeEach(() => {
  latest.props = {};
});

const optionOf = async (chart: React.ReactElement) => {
  render(chart);
  await screen.findByTestId('canvas');
  return latest.props['option'] as Option;
};
const data = [
  { month: 'Jan', a: 1, b: 2 },
  { month: 'Feb', a: 3, b: 4 },
];

it('takes a removed series and the legend off the chart', async () => {
  const chart = (keys: string[], showLegend: boolean) => (
    <LineChart
      data={data}
      xKey="month"
      series={keys.map((dataKey) => ({ dataKey }))}
      showLegend={showLegend}
    />
  );
  const { rerender } = render(chart(['a', 'b'], true));
  await screen.findByTestId('canvas');
  const instance = echarts.init(document.createElement('div'), null, {
    width: 300,
    height: 200,
  });
  const apply = () =>
    instance.setOption(latest.props['option'] as Record<string, unknown>, {
      replaceMerge: latest.props['replaceMerge'] as string[],
    });
  const shown = () => instance.getOption() as unknown as { series: { name: string }[] };
  apply();
  expect(shown().series.map(({ name }) => name)).toEqual(['a', 'b']);
  rerender(chart(['a'], false));
  apply();
  expect(
    shown()
      .series.filter(Boolean)
      .map(({ name }) => name),
  ).toEqual(['a']);
  expect((latest.props['option'] as Option).legend.show).toBe(false);
  instance.dispose();
});

it('draws waterfall steps across zero, and reads them with their sign', async () => {
  const { series, tooltip } = await optionOf(
    <WaterfallChart
      data={[
        { name: '<b>Loss</b>', value: 5, type: 'decrease' },
        { name: 'Gain', value: 12 },
      ]}
    />,
  );
  // From -5 to 0, and from -5 to 7.
  expect(series[0].data).toEqual([-5, -5]);
  expect(series[1].data).toMatchObject([{ value: 5 }, { value: 12 }]);
  expect(series.map(({ stackStrategy }) => stackStrategy)).toEqual(['all', 'all']);
  expect(tooltip.formatter([{ dataIndex: 0 }])).toBe('&lt;b&gt;Loss&lt;/b&gt;: <b>-5</b>');
  expect(screen.getByRole('row', { name: /Loss/ })).toHaveTextContent('-5');
});

it('starts waterfall steps at the total before them', async () => {
  const { series } = await optionOf(
    <WaterfallChart
      data={[
        { name: 'Start', value: 24, type: 'total' },
        { name: 'New', value: 4 },
        { name: 'Churn', value: -1 },
        { name: 'End', value: 27, type: 'total' },
      ]}
    />,
  );
  expect(series[0].data).toEqual([0, 24, 27, 0]);
});

it('keeps the size and name of scatter points in the same place, and shows them as text', async () => {
  const { series, tooltip } = await optionOf(
    <ScatterChart
      xLabel="<img src=x>"
      data={[
        { x: 1, y: 2, size: 10, name: 'One' },
        { x: 1, y: 2, size: 30 },
      ]}
    />,
  );
  expect(series[0].data).toEqual([
    { value: [1, 2], symbolSize: 10 },
    { value: [1, 2], symbolSize: 30 },
  ]);
  expect(tooltip.formatter({ dataIndex: 0 })).toBe('One<br/>&lt;img src=x&gt;: 1<br/>Y: 2');
});

it('tells negative heatmap values apart, and has a range without data', async () => {
  const cells: [number, number, number][] = [
    [0, 0, -4],
    [1, 0, -1],
  ];
  const chart = <HeatmapChart data={cells} xLabels={['a', 'b']} yLabels={['c']} />;
  expect((await optionOf(chart)).visualMap).toMatchObject({ min: -4, max: 0 });
});

it('does not animate for people who ask for less motion', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const chart = <LineChart data={data} xKey="month" series={[{ dataKey: 'a' }]} />;
  expect((await optionOf(chart)).animation).toBe(false);
  vi.unstubAllGlobals();
});

it('leaves out the flows that a Sankey chart cannot draw', async () => {
  const link = (source: string, target: string) => ({ source, target, value: 1 });
  const option = await optionOf(
    <SankeyChart
      nodes={['a', 'b', 'c', 'a'].map((name) => ({ name }))}
      links={[link('a', 'b'), link('b', 'c'), link('c', 'a'), link('b', 'b'), link('b', 'gone')]}
    />,
  );
  const instance = echarts.init(document.createElement('div'), null, { width: 300, height: 200 });
  expect(() => instance.setOption(option)).not.toThrow();
  const [series] = option.series as unknown as { data: unknown[]; links: unknown[] }[];
  expect(series?.data).toHaveLength(3);
  expect(series?.links).toEqual([link('a', 'b'), link('b', 'c')]);
});

it('does not read out NaN', () => {
  const { container } = render(
    <>
      <GaugeChart value={NaN} />
      <LineChart data={[{ month: 'Jan', a: NaN }]} xKey="month" series={[{ dataKey: 'a' }]} />
    </>,
  );
  expect(container).toHaveTextContent('0 / 100');
  expect(container).not.toHaveTextContent('NaN');
});
