import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  AreaChart,
  FunnelChart,
  HeatmapChart,
  LineChart,
  RadarChart,
  SankeyChart,
  ScatterChart,
  TreemapChart,
  WaterfallChart,
} from './Chart';

type Item = { label: { color: string }; children?: Item[] };
type Option = {
  series: { data: unknown[]; itemStyle: { color: string; borderColor: string } }[];
  tooltip: { formatter: (params: unknown) => string };
  visualMap: { min: number; max: number };
  xAxis: { nameTextStyle: object }[];
  yAxis: { nameTextStyle: object }[];
  radar: { splitArea: { areaStyle: { color: string[] } } };
};
const latest = vi.hoisted((): { option?: unknown } => ({}));
vi.mock('echarts-for-react/lib/core', () => ({
  default: ({ option }: { option: unknown }) => {
    latest.option = option;
    return <i data-testid="canvas" />;
  },
}));
const option = () => latest.option as Option;
const draw = async (chart: React.ReactElement) => {
  const result = render(chart);
  await screen.findByTestId('canvas');
  return result;
};

const root = document.documentElement;
beforeEach(() => {
  root.style.cssText =
    '--color-bg-base: #010101; --color-border: #020202; --color-fg-muted: #030303; --color-accent: #040404; --color-accent-contrast: #fefefe; --color-success-contrast: #fdfdfd;';
});
afterEach(() => {
  root.removeAttribute('style');
  delete root.dataset['contrast'];
  vi.unstubAllGlobals();
});

it.each([
  ['LineChart', LineChart],
  ['AreaChart', AreaChart],
])('%s shows a value that has no line to either side', async (_name, Chart) => {
  const values = [5, null, 7, 8, undefined, NaN, 0];
  await draw(
    <Chart
      data={values.map((a, i) => ({ month: `M${i}`, a })) as { month: string; a: number }[]}
      xKey="month"
      series={[{ dataKey: 'a' }]}
    />,
  );
  const dot = { symbol: 'circle', symbolSize: 7 };
  expect(option().series[0]).toMatchObject({ symbol: 'none', showAllSymbol: true });
  expect(option().series[0]?.data).toEqual([
    { value: 5, ...dot },
    null,
    7,
    8,
    undefined,
    NaN,
    { value: 0, ...dot },
  ]);
});

it('names the row and the column of a heatmap cell, as text', async () => {
  await draw(
    <HeatmapChart
      data={[
        [0, 0, 1],
        [1, 0, 1234],
      ]}
      xLabels={['Mon', 'Tue']}
      yLabels={['<b>Night</b>']}
    />,
  );
  const { formatter } = option().tooltip;
  expect(formatter({ dataIndex: 1 })).toBe('&lt;b&gt;Night&lt;/b&gt;<br/>Tue: <b>1,234</b>');
  expect(formatter({ dataIndex: 9 })).toBe('');
});

it('draws a heatmap with more cells than a call can have arguments', async () => {
  const labels = Array.from({ length: 500 }, (_, i) => String(i));
  const cells = labels.flatMap((_, y) =>
    labels.map((__, x): [number, number, number] => [x, y, x - y]),
  );
  await draw(<HeatmapChart data={cells} xLabels={labels} yLabels={labels} />);
  expect(option().visualMap).toMatchObject({ min: -499, max: 499 });
});

it.each([
  [
    'ScatterChart',
    (name: string) => <ScatterChart data={[{ x: 1, y: 2, name }]} />,
    { dataIndex: 0 },
  ],
  [
    'HeatmapChart',
    (name: string) => <HeatmapChart data={[[0, 0, 1]]} xLabels={[name]} yLabels={['y']} />,
    { dataIndex: 0 },
  ],
  [
    'WaterfallChart',
    (name: string) => <WaterfallChart data={[{ name, value: 1 }]} />,
    [{ dataIndex: 0 }],
  ],
])('%s is not drawn again when the app renders', async (_name, chart, params) => {
  const { rerender } = await draw(chart('first'));
  // ECharts for React compares the options, and no function is equal to another.
  const { formatter } = option().tooltip;
  rerender(chart('second'));
  expect(option().tooltip.formatter).toBe(formatter);
  expect(formatter(params)).toContain('second');
});

it('looks at each node once for a flow that leads back', () => {
  const layers = Array.from({ length: 8 }, (_, layer) =>
    [0, 1, 2, 3, 4].map((i) => `${layer}-${i}`),
  );
  const nodes = layers.flat().map((name) => ({ name }));
  const links = layers
    .slice(1)
    .flatMap((layer, i) =>
      layer.flatMap((target) => layers[i].map((source) => ({ source, target, value: 1 }))),
    )
    .reverse();
  const get = vi.spyOn(Map.prototype, 'get');
  render(<SankeyChart nodes={nodes} links={links} />);
  const lookups = get.mock.calls.filter(([key]) => /^\d-\d$/.test(String(key))).length;
  get.mockRestore();
  // For each flow all nodes at most, and not all the ways between them.
  expect(lookups).toBeLessThan(links.length * (nodes.length + 5));
});

it('waits for a size before it draws, as in a hidden tab', async () => {
  let resize = (_width: number) => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: (entries: object[]) => void) {
        resize = (width) => callback([{ contentRect: { width, height: width } }]);
      }
      observe = () => resize(0);
      disconnect = () => {};
    },
  );
  render(
    <SankeyChart
      nodes={[{ name: 'a' }, { name: 'b' }]}
      links={[{ source: 'a', target: 'b', value: 1 }]}
    />,
  );
  // Long enough for the chart to load.
  await act(() => import('echarts-for-react/lib/core'));
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
  expect(screen.queryByTestId('canvas')).not.toBeInTheDocument();
  act(() => resize(300));
  expect(await screen.findByTestId('canvas')).toBeInTheDocument();
});

it('follows a change to more contrast', async () => {
  await draw(<LineChart data={[{ m: 'Jan', a: 1 }]} xKey="m" series={[{ dataKey: 'a' }]} />);
  expect(option().series[0]?.itemStyle.color).toBe('#040404');
  root.style.setProperty('--color-accent', '#050505');
  root.dataset['contrast'] = 'more';
  await waitFor(() => expect(option().series[0]?.itemStyle.color).toBe('#050505'));
});

it('writes on each color of the palette in the color made for it', async () => {
  const data = [
    { name: 'a', value: 3, children: [{ name: 'in a', value: 3 }] },
    { name: 'b', value: 2 },
    { name: 'c', value: 1 },
  ];
  const colors = () => (option().series[0]?.data as Item[]).map(({ label }) => label.color);
  const { unmount } = await draw(<FunnelChart data={data} />);
  // White when an app has no such color.
  expect(colors()).toEqual(['#fefefe', '#fdfdfd', '#fff']);
  expect(option().series[0]?.itemStyle.borderColor).toBe('#010101');
  unmount();
  await draw(<TreemapChart data={data} />);
  expect(colors()).toEqual(['#fefefe', '#fdfdfd', '#fff']);
  expect((option().series[0]?.data as Item[])[0]?.children?.[0]?.label.color).toBe('#fefefe');
});

it('takes the names of axes and the bands of a radar from the theme', async () => {
  const { unmount } = await draw(<ScatterChart data={[{ x: 1, y: 1 }]} xLabel="W" yLabel="H" />);
  for (const axis of [option().xAxis[0], option().yAxis[0]]) {
    expect(axis?.nameTextStyle).toEqual({ color: '#030303' });
  }
  unmount();
  await draw(<RadarChart categories={['a', 'b', 'c']} series={[{ name: 's', data: [1, 2, 3] }]} />);
  expect(option().radar.splitArea.areaStyle.color).toEqual(['transparent', 'rgba(2, 2, 2, 0.25)']);
});
